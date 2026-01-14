import { Component, inject, OnInit, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiService } from '../../../core/services';
import { VariableResponse, VariableRequest, BlogResponse } from '../../../core/models';

interface ThemeJson {
  [key: string]: string;
}

type EditorMode = 'global' | 'blog';

@Component({
  selector: 'app-theme-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="theme-editor-page">
      <header class="page-header">
        <div>
          <h1>Editor de Tema</h1>
          <p>Edite o JSON para atualizar o tema em tempo real</p>
        </div>
        <div class="header-actions">
          <button class="btn-secondary" (click)="resetToOriginal()">
            <span class="material-symbols-outlined">restart_alt</span>
            Resetar
          </button>
          <button class="btn-primary" (click)="saveTheme()" [disabled]="saving() || !hasChanges()">
            @if (saving()) {
              <span class="spinner-small"></span>
              Salvando...
            } @else {
              <span class="material-symbols-outlined">save</span>
              Salvar Alterações
            }
          </button>
        </div>
      </header>

      <!-- Scope Selector -->
      <div class="scope-selector">
        <div class="scope-tabs">
          <button 
            class="scope-tab" 
            [class.active]="editorMode() === 'global'"
            (click)="switchMode('global')">
            <span class="material-symbols-outlined">public</span>
            Variáveis Globais
          </button>
          <button 
            class="scope-tab" 
            [class.active]="editorMode() === 'blog'"
            (click)="switchMode('blog')">
            <span class="material-symbols-outlined">language</span>
            Variáveis por Blog
          </button>
        </div>

        @if (editorMode() === 'blog') {
          <div class="blog-selector">
            <label>Selecione o Blog:</label>
            <select [ngModel]="selectedBlogId()" (ngModelChange)="onBlogChange($event)">
              <option value="">-- Selecione um blog --</option>
              @for (blog of blogs(); track blog.id) {
                <option [value]="blog.id">{{ blog.name }} ({{ blog.slug }})</option>
              }
            </select>
            @if (selectedBlog()) {
              <span class="selected-blog-info">
                <span class="material-symbols-outlined">info</span>
                Editando: {{ selectedBlog()?.name }}
              </span>
            }
          </div>
        }
      </div>

      @if (loading()) {
        <div class="loading-state">
          <div class="spinner"></div>
          <span>Carregando variáveis...</span>
        </div>
      } @else if (editorMode() === 'blog' && !selectedBlogId()) {
        <div class="empty-state">
          <span class="material-symbols-outlined">touch_app</span>
          <h3>Selecione um Blog</h3>
          <p>Escolha um blog acima para editar suas variáveis de tema</p>
        </div>
      } @else {
        <div class="editor-layout">
          <!-- JSON Editor -->
          <section class="editor-section">
            <div class="section-header">
              <h2>
                <span class="material-symbols-outlined">code</span> 
                Editor JSON
                @if (editorMode() === 'blog' && selectedBlog()) {
                  <span class="badge">{{ selectedBlog()?.slug }}</span>
                }
              </h2>
              <div class="editor-status">
                @if (jsonError()) {
                  <span class="status error">
                    <span class="material-symbols-outlined">error</span>
                    {{ jsonError() }}
                  </span>
                } @else if (hasChanges()) {
                  <span class="status warning">
                    <span class="material-symbols-outlined">edit</span>
                    Alterações não salvas
                  </span>
                } @else {
                  <span class="status success">
                    <span class="material-symbols-outlined">check_circle</span>
                    Sincronizado
                  </span>
                }
              </div>
            </div>
            
            <div class="editor-wrapper" [class.has-error]="jsonError()">
              <div class="line-numbers">
                @for (line of lineNumbers(); track line) {
                  <span>{{ line }}</span>
                }
              </div>
              <textarea 
                #editorTextarea
                class="json-editor"
                [ngModel]="jsonText()"
                (ngModelChange)="onJsonChange($event)"
                (keydown)="handleKeydown($event, editorTextarea)"
                (scroll)="syncScroll($event)"
                spellcheck="false"
              ></textarea>
            </div>

          <div class="editor-toolbar">
            <button class="tool-btn" (click)="formatJson()" title="Formatar JSON">
              <span class="material-symbols-outlined">format_align_left</span>
              Formatar
            </button>
            <button class="tool-btn" (click)="copyJson()" title="Copiar JSON">
              <span class="material-symbols-outlined">content_copy</span>
              Copiar
            </button>
            <button class="tool-btn" (click)="downloadJson()" title="Baixar JSON">
              <span class="material-symbols-outlined">download</span>
              Exportar
            </button>
            <label class="tool-btn" title="Importar JSON">
              <span class="material-symbols-outlined">upload</span>
              Importar
              <input type="file" accept=".json" (change)="importJson($event)" hidden />
            </label>
          </div>
        </section>

        <!-- Preview Section -->
        <section class="preview-section">
          <div class="section-header">
            <h2><span class="material-symbols-outlined">visibility</span> Preview</h2>
            <div class="preview-tabs">
              <button 
                class="preview-tab" 
                [class.active]="previewTab() === 'components'"
                (click)="previewTab.set('components')">
                Componentes
              </button>
              <button 
                class="preview-tab" 
                [class.active]="previewTab() === 'colors'"
                (click)="previewTab.set('colors')">
                Cores
              </button>
              <button 
                class="preview-tab" 
                [class.active]="previewTab() === 'typography'"
                (click)="previewTab.set('typography')">
                Tipografia
              </button>
            </div>
          </div>

          <div class="preview-content" [style]="previewStyles()">
            @switch (previewTab()) {
              @case ('components') {
                <div class="preview-components">
                  <!-- Card Preview -->
                  <div class="preview-card">
                    <div class="card-image"></div>
                    <div class="card-content">
                      <h3>Título do Post</h3>
                      <p>Esta é uma prévia de como os cards ficarão com as novas configurações do tema.</p>
                      <div class="card-meta">
                        <span class="author">Autor</span>
                        <span>•</span>
                        <span>13 Jan 2026</span>
                      </div>
                    </div>
                  </div>

                  <!-- Buttons Preview -->
                  <div class="preview-buttons">
                    <button class="btn preview-primary">Botão Primário</button>
                    <button class="btn preview-secondary">Botão Secundário</button>
                    <button class="btn preview-outline">Botão Outline</button>
                  </div>

                  <!-- Form Preview -->
                  <div class="preview-form">
                    <input type="text" placeholder="Campo de texto" class="preview-input" />
                    <button class="btn preview-primary">Enviar</button>
                  </div>

                  <!-- Alert Previews -->
                  <div class="preview-alerts">
                    <div class="alert alert-success">Mensagem de sucesso</div>
                    <div class="alert alert-error">Mensagem de erro</div>
                    <div class="alert alert-warning">Mensagem de alerta</div>
                    <div class="alert alert-info">Mensagem informativa</div>
                  </div>
                </div>
              }
              @case ('colors') {
                <div class="preview-colors">
                  <div class="color-group">
                    <h4>Cores Primárias</h4>
                    <div class="color-grid">
                      <div class="color-swatch primary">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Primary</span>
                        <code>{{ getVariable('--primary-color') }}</code>
                      </div>
                      <div class="color-swatch secondary">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Secondary</span>
                        <code>{{ getVariable('--secondary-color') }}</code>
                      </div>
                      <div class="color-swatch accent">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Accent</span>
                        <code>{{ getVariable('--accent-color') }}</code>
                      </div>
                    </div>
                  </div>

                  <div class="color-group">
                    <h4>Cores de Texto</h4>
                    <div class="color-grid">
                      <div class="color-swatch text">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Text</span>
                        <code>{{ getVariable('--text-color') }}</code>
                      </div>
                      <div class="color-swatch text-secondary">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Secondary</span>
                        <code>{{ getVariable('--text-secondary') }}</code>
                      </div>
                      <div class="color-swatch text-muted">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Muted</span>
                        <code>{{ getVariable('--text-muted') }}</code>
                      </div>
                    </div>
                  </div>

                  <div class="color-group">
                    <h4>Cores de Fundo</h4>
                    <div class="color-grid">
                      <div class="color-swatch background">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Background</span>
                        <code>{{ getVariable('--background-color') }}</code>
                      </div>
                      <div class="color-swatch surface">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Surface</span>
                        <code>{{ getVariable('--surface-color') }}</code>
                      </div>
                      <div class="color-swatch card-bg">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Card</span>
                        <code>{{ getVariable('--card-background') }}</code>
                      </div>
                    </div>
                  </div>

                  <div class="color-group">
                    <h4>Cores de Status</h4>
                    <div class="color-grid">
                      <div class="color-swatch success">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Success</span>
                        <code>{{ getVariable('--success-color') }}</code>
                      </div>
                      <div class="color-swatch error">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Error</span>
                        <code>{{ getVariable('--error-color') }}</code>
                      </div>
                      <div class="color-swatch warning">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Warning</span>
                        <code>{{ getVariable('--warning-color') }}</code>
                      </div>
                      <div class="color-swatch info">
                        <div class="swatch-color"></div>
                        <span class="swatch-name">Info</span>
                        <code>{{ getVariable('--info-color') }}</code>
                      </div>
                    </div>
                  </div>
                </div>
              }
              @case ('typography') {
                <div class="preview-typography">
                  <div class="typo-sample">
                    <span class="typo-label">Font Family</span>
                    <p class="typo-value font-family">{{ getVariable('--font-family') || 'Inter, sans-serif' }}</p>
                  </div>
                  
                  <div class="typo-sample">
                    <span class="typo-label">Heading 1</span>
                    <h1 class="sample-h1">Título Principal</h1>
                  </div>
                  
                  <div class="typo-sample">
                    <span class="typo-label">Heading 2</span>
                    <h2 class="sample-h2">Subtítulo do Post</h2>
                  </div>
                  
                  <div class="typo-sample">
                    <span class="typo-label">Heading 3</span>
                    <h3 class="sample-h3">Seção do Conteúdo</h3>
                  </div>
                  
                  <div class="typo-sample">
                    <span class="typo-label">Body Text</span>
                    <p class="sample-body">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                  </div>
                  
                  <div class="typo-sample">
                    <span class="typo-label">Small Text</span>
                    <small class="sample-small">Texto auxiliar e metadados</small>
                  </div>

                  <div class="typo-specs">
                    <div class="spec">
                      <span class="spec-label">Base Size</span>
                      <span class="spec-value">{{ getVariable('--font-size-base') || '16px' }}</span>
                    </div>
                    <div class="spec">
                      <span class="spec-label">Line Height</span>
                      <span class="spec-value">{{ getVariable('--line-height-base') || '1.6' }}</span>
                    </div>
                  </div>
                </div>
              }
            }
          </div>
        </section>
      </div>
      }

      <!-- Success Toast -->
      @if (showSuccess()) {
        <div class="toast success">
          <span class="material-symbols-outlined">check_circle</span>
          Tema atualizado com sucesso!
        </div>
      }
    </div>
  `,
  styles: `
    .theme-editor-page {
      padding: var(--spacing-lg, 1.5rem);
      max-width: 1600px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--spacing-xl, 2rem);

      h1 {
        font-size: 1.75rem;
        color: var(--text-color, #1a1a2e);
        margin: 0;
      }

      p {
        color: var(--text-muted, #888);
        margin: 0.25rem 0 0;
      }
    }

    .header-actions {
      display: flex;
      gap: var(--spacing-sm, 0.5rem);
    }

    .btn-primary, .btn-secondary {
      display: flex;
      align-items: center;
      gap: var(--spacing-xs, 0.25rem);
      padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
      border-radius: var(--border-radius-md, 8px);
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;

      span {
        font-size: 1.25rem;
      }
    }

    .btn-primary {
      background: var(--primary-color, #667eea);
      color: white;
      border: none;

      &:hover:not(:disabled) {
        background: var(--secondary-color, #764ba2);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .btn-secondary {
      background: var(--surface-color, white);
      color: var(--text-color, #1a1a2e);
      border: 1px solid var(--border-color, #e0e0e0);

      &:hover {
        background: var(--background-color, #f5f5f5);
      }
    }

    .spinner-small {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255,255,255,0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    /* Scope Selector */
    .scope-selector {
      margin-bottom: var(--spacing-lg, 1.5rem);
      padding: var(--spacing-md, 1rem);
      background: var(--surface-color, white);
      border-radius: var(--border-radius-lg, 12px);
      box-shadow: var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.08));
    }

    .scope-tabs {
      display: flex;
      gap: var(--spacing-sm, 0.5rem);
      margin-bottom: var(--spacing-md, 1rem);
    }

    .scope-tab {
      display: flex;
      align-items: center;
      gap: var(--spacing-xs, 0.25rem);
      padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
      background: transparent;
      border: 2px solid var(--border-color, #e0e0e0);
      border-radius: var(--border-radius-md, 8px);
      font-size: 0.95rem;
      font-weight: 500;
      color: var(--text-secondary, #666);
      cursor: pointer;
      transition: all 0.2s;

      span {
        font-size: 1.25rem;
      }

      &:hover {
        border-color: var(--primary-color, #667eea);
        color: var(--primary-color, #667eea);
      }

      &.active {
        background: var(--primary-color, #667eea);
        border-color: var(--primary-color, #667eea);
        color: white;
      }
    }

    .blog-selector {
      display: flex;
      align-items: center;
      gap: var(--spacing-md, 1rem);
      flex-wrap: wrap;

      label {
        font-weight: 500;
        color: var(--text-color, #1a1a2e);
      }

      select {
        flex: 1;
        min-width: 250px;
        max-width: 400px;
        padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
        border: 1px solid var(--border-color, #e0e0e0);
        border-radius: var(--border-radius-md, 8px);
        font-size: 0.95rem;
        background: white;
        cursor: pointer;

        &:focus {
          outline: none;
          border-color: var(--primary-color, #667eea);
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
      }

      .selected-blog-info {
        display: flex;
        align-items: center;
        gap: var(--spacing-xs, 0.25rem);
        padding: var(--spacing-xs, 0.25rem) var(--spacing-sm, 0.5rem);
        background: rgba(102, 126, 234, 0.1);
        color: var(--primary-color, #667eea);
        border-radius: var(--border-radius-sm, 4px);
        font-size: 0.85rem;

        span {
          font-size: 1rem;
        }
      }
    }

    .loading-state, .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--spacing-xxl, 4rem);
      background: var(--surface-color, white);
      border-radius: var(--border-radius-lg, 12px);
      box-shadow: var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.08));
      min-height: 400px;

      .spinner {
        width: 48px;
        height: 48px;
        border: 4px solid var(--border-color, #e0e0e0);
        border-top-color: var(--primary-color, #667eea);
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
        margin-bottom: var(--spacing-md, 1rem);
      }

      span.material-symbols-outlined {
        font-size: 4rem;
        color: var(--text-muted, #888);
        margin-bottom: var(--spacing-md, 1rem);
      }

      h3 {
        margin: 0 0 var(--spacing-sm, 0.5rem);
        color: var(--text-color, #1a1a2e);
      }

      p {
        margin: 0;
        color: var(--text-muted, #888);
      }
    }

    .badge {
      display: inline-block;
      padding: 0.15rem 0.5rem;
      background: rgba(102, 126, 234, 0.15);
      color: var(--primary-color, #667eea);
      border-radius: var(--border-radius-sm, 4px);
      font-size: 0.75rem;
      font-weight: 600;
      margin-left: var(--spacing-sm, 0.5rem);
    }

    .editor-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--spacing-lg, 1.5rem);
      min-height: calc(100vh - 200px);
    }

    .editor-section, .preview-section {
      background: var(--surface-color, white);
      border-radius: var(--border-radius-lg, 12px);
      box-shadow: var(--shadow-md, 0 4px 12px rgba(0,0,0,0.1));
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--spacing-md, 1rem) var(--spacing-lg, 1.5rem);
      border-bottom: 1px solid var(--border-color, #e0e0e0);
      background: var(--background-color, #f8f9fa);

      h2 {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm, 0.5rem);
        font-size: 1rem;
        font-weight: 600;
        color: var(--text-color, #1a1a2e);
        margin: 0;

        span {
          font-size: 1.25rem;
          color: var(--primary-color, #667eea);
        }
      }
    }

    .editor-status {
      .status {
        display: flex;
        align-items: center;
        gap: var(--spacing-xs, 0.25rem);
        font-size: 0.85rem;
        padding: var(--spacing-xs, 0.25rem) var(--spacing-sm, 0.5rem);
        border-radius: var(--border-radius-sm, 4px);

        span {
          font-size: 1rem;
        }

        &.success {
          background: rgba(40, 167, 69, 0.1);
          color: #28a745;
        }

        &.warning {
          background: rgba(255, 193, 7, 0.1);
          color: #d39e00;
        }

        &.error {
          background: rgba(220, 53, 69, 0.1);
          color: #dc3545;
        }
      }
    }

    .editor-wrapper {
      flex: 1;
      display: flex;
      position: relative;
      overflow: hidden;
      
      &.has-error {
        border: 2px solid #dc3545;
      }
    }

    .line-numbers {
      padding: var(--spacing-md, 1rem) var(--spacing-sm, 0.5rem);
      background: #1e1e2e;
      color: #6c7086;
      font-family: 'Fira Code', 'Monaco', monospace;
      font-size: 0.875rem;
      line-height: 1.5;
      text-align: right;
      user-select: none;
      min-width: 50px;
      overflow: hidden;

      span {
        display: block;
      }
    }

    .json-editor {
      flex: 1;
      padding: var(--spacing-md, 1rem);
      background: #282a36;
      color: #f8f8f2;
      font-family: 'Fira Code', 'Monaco', monospace;
      font-size: 0.875rem;
      line-height: 1.5;
      border: none;
      resize: none;
      outline: none;
      overflow: auto;
      tab-size: 2;
      white-space: pre;

      &::selection {
        background: rgba(102, 126, 234, 0.3);
      }
    }

    .editor-toolbar {
      display: flex;
      gap: var(--spacing-xs, 0.25rem);
      padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
      background: #1e1e2e;
      border-top: 1px solid #44475a;
    }

    .tool-btn {
      display: flex;
      align-items: center;
      gap: var(--spacing-xs, 0.25rem);
      padding: var(--spacing-xs, 0.25rem) var(--spacing-sm, 0.5rem);
      background: transparent;
      color: #cdd6f4;
      border: 1px solid transparent;
      border-radius: var(--border-radius-sm, 4px);
      font-size: 0.8rem;
      cursor: pointer;
      transition: all 0.2s;

      span {
        font-size: 1rem;
      }

      &:hover {
        background: #44475a;
        border-color: #6272a4;
      }
    }

    .preview-tabs {
      display: flex;
      gap: var(--spacing-xs, 0.25rem);
    }

    .preview-tab {
      padding: var(--spacing-xs, 0.25rem) var(--spacing-sm, 0.5rem);
      background: transparent;
      border: 1px solid var(--border-color, #e0e0e0);
      border-radius: var(--border-radius-sm, 4px);
      font-size: 0.85rem;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: var(--surface-color, white);
      }

      &.active {
        background: var(--primary-color, #667eea);
        border-color: var(--primary-color, #667eea);
        color: white;
      }
    }

    .preview-content {
      flex: 1;
      padding: var(--spacing-lg, 1.5rem);
      overflow: auto;
      background: var(--background-color, #f8f9fa);
    }

    /* Preview Components */
    .preview-components {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-lg, 1.5rem);
    }

    .preview-card {
      background: var(--card-background, white);
      border-radius: var(--border-radius-lg, 12px);
      box-shadow: var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.08));
      overflow: hidden;

      .card-image {
        height: 120px;
        background: linear-gradient(135deg, var(--primary-color, #667eea), var(--secondary-color, #764ba2));
      }

      .card-content {
        padding: var(--spacing-md, 1rem);

        h3 {
          margin: 0 0 var(--spacing-sm, 0.5rem);
          color: var(--text-color, #1a1a2e);
          font-size: 1.1rem;
        }

        p {
          margin: 0 0 var(--spacing-sm, 0.5rem);
          color: var(--text-secondary, #666);
          font-size: 0.9rem;
          line-height: 1.5;
        }

        .card-meta {
          display: flex;
          gap: var(--spacing-sm, 0.5rem);
          color: var(--text-muted, #888);
          font-size: 0.8rem;
        }
      }
    }

    .preview-buttons {
      display: flex;
      gap: var(--spacing-sm, 0.5rem);
      flex-wrap: wrap;

      .btn {
        padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
        border-radius: var(--border-radius-md, 8px);
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
      }

      .preview-primary {
        background: var(--primary-color, #667eea);
        color: white;
        border: none;

        &:hover {
          filter: brightness(0.9);
        }
      }

      .preview-secondary {
        background: var(--secondary-color, #764ba2);
        color: white;
        border: none;

        &:hover {
          filter: brightness(0.9);
        }
      }

      .preview-outline {
        background: transparent;
        color: var(--primary-color, #667eea);
        border: 2px solid var(--primary-color, #667eea);

        &:hover {
          background: var(--primary-color, #667eea);
          color: white;
        }
      }
    }

    .preview-form {
      display: flex;
      gap: var(--spacing-sm, 0.5rem);

      .preview-input {
        flex: 1;
        padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
        border: 1px solid var(--border-color, #e0e0e0);
        border-radius: var(--border-radius-md, 8px);
        font-size: 0.95rem;

        &:focus {
          outline: none;
          border-color: var(--primary-color, #667eea);
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
      }
    }

    .preview-alerts {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-sm, 0.5rem);

      .alert {
        padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
        border-radius: var(--border-radius-md, 8px);
        font-size: 0.9rem;

        &.alert-success {
          background: rgba(40, 167, 69, 0.1);
          color: var(--success-color, #28a745);
          border: 1px solid var(--success-color, #28a745);
        }

        &.alert-error {
          background: rgba(220, 53, 69, 0.1);
          color: var(--error-color, #dc3545);
          border: 1px solid var(--error-color, #dc3545);
        }

        &.alert-warning {
          background: rgba(255, 193, 7, 0.1);
          color: var(--warning-color, #ffc107);
          border: 1px solid var(--warning-color, #ffc107);
        }

        &.alert-info {
          background: rgba(23, 162, 184, 0.1);
          color: var(--info-color, #17a2b8);
          border: 1px solid var(--info-color, #17a2b8);
        }
      }
    }

    /* Preview Colors */
    .preview-colors {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-lg, 1.5rem);
    }

    .color-group {
      h4 {
        margin: 0 0 var(--spacing-sm, 0.5rem);
        font-size: 0.9rem;
        color: var(--text-muted, #888);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }

    .color-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: var(--spacing-md, 1rem);
    }

    .color-swatch {
      text-align: center;

      .swatch-color {
        height: 60px;
        border-radius: var(--border-radius-md, 8px);
        margin-bottom: var(--spacing-sm, 0.5rem);
        box-shadow: inset 0 0 0 1px rgba(0,0,0,0.1);
      }

      .swatch-name {
        display: block;
        font-weight: 500;
        font-size: 0.85rem;
        color: var(--text-color, #1a1a2e);
      }

      code {
        font-size: 0.75rem;
        color: var(--text-muted, #888);
      }

      &.primary .swatch-color { background: var(--primary-color, #667eea); }
      &.secondary .swatch-color { background: var(--secondary-color, #764ba2); }
      &.accent .swatch-color { background: var(--accent-color, #f093fb); }
      &.text .swatch-color { background: var(--text-color, #1a1a2e); }
      &.text-secondary .swatch-color { background: var(--text-secondary, #666); }
      &.text-muted .swatch-color { background: var(--text-muted, #888); }
      &.background .swatch-color { background: var(--background-color, #f8f9fa); }
      &.surface .swatch-color { background: var(--surface-color, white); }
      &.card-bg .swatch-color { background: var(--card-background, white); }
      &.success .swatch-color { background: var(--success-color, #28a745); }
      &.error .swatch-color { background: var(--error-color, #dc3545); }
      &.warning .swatch-color { background: var(--warning-color, #ffc107); }
      &.info .swatch-color { background: var(--info-color, #17a2b8); }
    }

    /* Preview Typography */
    .preview-typography {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-lg, 1.5rem);
    }

    .typo-sample {
      padding-bottom: var(--spacing-md, 1rem);
      border-bottom: 1px solid var(--border-color, #e0e0e0);

      .typo-label {
        display: block;
        font-size: 0.75rem;
        color: var(--text-muted, #888);
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: var(--spacing-xs, 0.25rem);
      }

      .sample-h1 {
        font-size: 2rem;
        color: var(--text-color, #1a1a2e);
        margin: 0;
      }

      .sample-h2 {
        font-size: 1.5rem;
        color: var(--text-color, #1a1a2e);
        margin: 0;
      }

      .sample-h3 {
        font-size: 1.25rem;
        color: var(--text-color, #1a1a2e);
        margin: 0;
      }

      .sample-body {
        font-size: var(--font-size-base, 16px);
        line-height: var(--line-height-base, 1.6);
        color: var(--text-color, #1a1a2e);
        margin: 0;
      }

      .sample-small {
        font-size: 0.875rem;
        color: var(--text-muted, #888);
      }

      .font-family {
        font-family: var(--font-family, 'Inter', sans-serif);
        color: var(--text-color, #1a1a2e);
        margin: 0;
      }
    }

    .typo-specs {
      display: flex;
      gap: var(--spacing-lg, 1.5rem);
      padding: var(--spacing-md, 1rem);
      background: var(--surface-color, white);
      border-radius: var(--border-radius-md, 8px);

      .spec {
        .spec-label {
          display: block;
          font-size: 0.75rem;
          color: var(--text-muted, #888);
          margin-bottom: var(--spacing-xs, 0.25rem);
        }

        .spec-value {
          font-weight: 600;
          color: var(--text-color, #1a1a2e);
        }
      }
    }

    /* Toast */
    .toast {
      position: fixed;
      bottom: 2rem;
      right: 2rem;
      display: flex;
      align-items: center;
      gap: var(--spacing-sm, 0.5rem);
      padding: var(--spacing-md, 1rem) var(--spacing-lg, 1.5rem);
      border-radius: var(--border-radius-md, 8px);
      box-shadow: var(--shadow-lg, 0 8px 24px rgba(0,0,0,0.15));
      animation: slideIn 0.3s ease-out;
      z-index: 1000;

      &.success {
        background: #28a745;
        color: white;
      }

      span {
        font-size: 1.25rem;
      }
    }

    @keyframes slideIn {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media (max-width: 1200px) {
      .editor-layout {
        grid-template-columns: 1fr;
      }

      .editor-section {
        min-height: 400px;
      }

      .preview-section {
        min-height: 500px;
      }
    }
  `,
})
export class ThemeEditorComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showSuccess = signal(false);
  readonly jsonText = signal('');
  readonly jsonError = signal<string | null>(null);
  readonly previewTab = signal<'components' | 'colors' | 'typography'>('components');
  
  // Blog selection
  readonly editorMode = signal<EditorMode>('global');
  readonly blogs = signal<BlogResponse[]>([]);
  readonly selectedBlogId = signal<string>('');
  readonly selectedBlog = computed(() => 
    this.blogs().find(b => b.id === this.selectedBlogId())
  );
  
  private originalVariables = signal<VariableResponse[]>([]);
  private currentTheme = signal<ThemeJson>({});
  private originalJson = '';

  readonly lineNumbers = computed(() => {
    const lines = this.jsonText().split('\n').length;
    return Array.from({ length: Math.max(lines, 20) }, (_, i) => i + 1);
  });

  readonly hasChanges = computed(() => {
    return this.jsonText() !== this.originalJson;
  });

  readonly previewStyles = computed(() => {
    const theme = this.currentTheme();
    let styles = '';
    for (const [key, value] of Object.entries(theme)) {
      if (key.startsWith('--')) {
        styles += `${key}: ${value}; `;
      }
    }
    return styles;
  });

  constructor() {
    // Effect to update preview when JSON changes
    effect(() => {
      const text = this.jsonText();
      try {
        const parsed = JSON.parse(text);
        this.currentTheme.set(parsed);
        this.jsonError.set(null);
        // Apply to document for live preview
        this.applyThemeToDocument(parsed);
      } catch (e) {
        this.jsonError.set('JSON inválido');
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.loadBlogs();
    this.loadVariables();
  }

  loadBlogs(): void {
    this.adminApi.getBlogs().subscribe({
      next: (blogs) => this.blogs.set(blogs),
      error: (err) => console.error('Error loading blogs:', err),
    });
  }

  loadVariables(): void {
    this.loading.set(true);
    
    const observable = this.editorMode() === 'global' 
      ? this.adminApi.getGlobalVariables()
      : this.adminApi.getBlogVariables(this.selectedBlogId());
      
    observable.subscribe({
      next: (variables) => {
        this.originalVariables.set(variables);
        const theme = this.variablesToJson(variables);
        this.currentTheme.set(theme);
        const json = JSON.stringify(theme, null, 2);
        this.jsonText.set(json);
        this.originalJson = json;
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading variables:', err);
        this.loading.set(false);
      },
    });
  }

  switchMode(mode: EditorMode): void {
    if (this.editorMode() === mode) return;
    
    this.editorMode.set(mode);
    this.selectedBlogId.set('');
    
    if (mode === 'global') {
      this.loadVariables();
    } else {
      // Clear editor until blog is selected
      this.jsonText.set('');
      this.originalJson = '';
      this.originalVariables.set([]);
      this.currentTheme.set({});
      this.loading.set(false);
    }
  }

  onBlogChange(blogId: string): void {
    this.selectedBlogId.set(blogId);
    if (blogId) {
      this.loadVariables();
    } else {
      this.jsonText.set('');
      this.originalJson = '';
      this.originalVariables.set([]);
      this.currentTheme.set({});
    }
  }

  private variablesToJson(variables: VariableResponse[]): ThemeJson {
    const json: ThemeJson = {};
    variables.forEach(v => {
      json[v.key] = v.value;
    });
    // Sort keys alphabetically
    return Object.keys(json)
      .sort()
      .reduce((acc, key) => {
        acc[key] = json[key];
        return acc;
      }, {} as ThemeJson);
  }

  onJsonChange(text: string): void {
    this.jsonText.set(text);
  }

  handleKeydown(event: KeyboardEvent, textarea: HTMLTextAreaElement): void {
    // Handle Tab key for indentation
    if (event.key === 'Tab') {
      event.preventDefault();
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = this.jsonText();
      
      if (event.shiftKey) {
        // Outdent
        const beforeCursor = text.substring(0, start);
        const lineStart = beforeCursor.lastIndexOf('\n') + 1;
        const lineContent = text.substring(lineStart, start);
        
        if (lineContent.startsWith('  ')) {
          const newText = text.substring(0, lineStart) + lineContent.substring(2) + text.substring(start);
          this.jsonText.set(newText);
          setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = start - 2;
          });
        }
      } else {
        // Indent
        const newText = text.substring(0, start) + '  ' + text.substring(end);
        this.jsonText.set(newText);
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 2;
        });
      }
    }
  }

  syncScroll(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    const lineNumbers = textarea.previousElementSibling as HTMLElement;
    if (lineNumbers) {
      lineNumbers.scrollTop = textarea.scrollTop;
    }
  }

  formatJson(): void {
    try {
      const parsed = JSON.parse(this.jsonText());
      this.jsonText.set(JSON.stringify(parsed, null, 2));
    } catch {
      // Already has error set
    }
  }

  copyJson(): void {
    navigator.clipboard.writeText(this.jsonText());
  }

  downloadJson(): void {
    const blob = new Blob([this.jsonText()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const blogSlug = this.selectedBlog()?.slug;
    a.download = blogSlug ? `theme-${blogSlug}.json` : 'theme-global.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  importJson(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        try {
          JSON.parse(content); // Validate
          this.jsonText.set(content);
          this.formatJson();
        } catch {
          this.jsonError.set('Arquivo JSON inválido');
        }
      };
      reader.readAsText(file);
    }
    input.value = ''; // Reset for re-import
  }

  resetToOriginal(): void {
    this.jsonText.set(this.originalJson);
  }

  saveTheme(): void {
    if (this.jsonError()) return;

    this.saving.set(true);
    const theme = this.currentTheme();
    const original = this.originalVariables();
    const isGlobal = this.editorMode() === 'global';
    const blogId = this.selectedBlogId();

    // Create batch update requests
    const requests: VariableRequest[] = [];
    
    for (const [key, value] of Object.entries(theme)) {
      const existingVar = original.find(v => v.key === key);
      if (existingVar) {
        // Update existing
        if (existingVar.value !== value) {
          requests.push({
            id: existingVar.id,
            key,
            value,
            description: existingVar.description,
          });
        }
      } else {
        // New variable
        requests.push({
          key,
          value,
          scope: isGlobal ? 'GLOBAL' : 'BLOG',
          blogId: isGlobal ? undefined : blogId,
        });
      }
    }

    if (requests.length === 0) {
      this.saving.set(false);
      return;
    }

    this.adminApi.batchUpdateVariables(requests).subscribe({
      next: () => {
        this.saving.set(false);
        this.originalJson = this.jsonText();
        this.loadVariables(); // Refresh
        this.showSuccess.set(true);
        setTimeout(() => this.showSuccess.set(false), 3000);
      },
      error: (err) => {
        console.error('Error saving theme:', err);
        this.saving.set(false);
      },
    });
  }

  getVariable(key: string): string {
    return this.currentTheme()[key] || '';
  }

  private applyThemeToDocument(theme: ThemeJson): void {
    const root = document.documentElement;
    for (const [key, value] of Object.entries(theme)) {
      if (key.startsWith('--')) {
        root.style.setProperty(key, value);
      }
    }
  }
}
