import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PublicApiService } from '../../../core/services';
import { BlogConfigResponse } from '../../../core/models';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-contact-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="contact-page">
      <div class="container">
        <div class="page-header">
          <h1>Entre em Contato</h1>
          <div class="header-line"></div>
          <p class="header-subtitle">Adoraríamos ouvir você! Preencha o formulário abaixo.</p>
        </div>

        <div class="contact-content">
          <!-- Contact Form -->
          <div class="contact-form-wrapper">
            <form class="contact-form" (ngSubmit)="submitForm()">
              <div class="form-row">
                <div class="form-group">
                  <label for="name">Nome * <span class="char-hint">(2-200 caracteres)</span></label>
                  <input 
                    type="text" 
                    id="name" 
                    [(ngModel)]="formData.name"
                    name="name"
                    required
                    minlength="2"
                    maxlength="200"
                    placeholder="Seu nome completo"
                    #nameInput="ngModel"
                  />
                  @if (nameInput.touched && nameInput.errors?.['minlength']) {
                    <span class="field-error">Nome deve ter pelo menos 2 caracteres</span>
                  }
                </div>
                <div class="form-group">
                  <label for="email">Email * <span class="char-hint">(máx. 200 caracteres)</span></label>
                  <input 
                    type="email" 
                    id="email" 
                    [(ngModel)]="formData.email"
                    name="email"
                    required
                    maxlength="200"
                    placeholder="seu@email.com"
                    #emailInput="ngModel"
                  />
                  @if (emailInput.touched && emailInput.errors?.['email']) {
                    <span class="field-error">Email inválido</span>
                  }
                </div>
              </div>

              <div class="form-group">
                <label for="subject">Assunto *</label>
                <select 
                  id="subject" 
                  [(ngModel)]="formData.subject"
                  name="subject"
                  required
                  #subjectInput="ngModel">
                  <option value="">Selecione um assunto</option>
                  <option value="duvida">Dúvida sobre o conteúdo</option>
                  <option value="parceria">Proposta de parceria</option>
                  <option value="publicidade">Publicidade</option>
                  <option value="sugestao">Sugestão de tema</option>
                  <option value="outro">Outro</option>
                </select>
                @if (subjectInput.touched && subjectInput.errors?.['required']) {
                  <span class="field-error">Selecione um assunto</span>
                }
              </div>

              <div class="form-group">
                <label for="message">Mensagem * <span class="char-hint">(10-5000 caracteres)</span></label>
                <textarea 
                  id="message" 
                  [(ngModel)]="formData.message"
                  name="message"
                  required
                  minlength="10"
                  maxlength="5000"
                  rows="6"
                  placeholder="Digite sua mensagem aqui..."
                  #messageInput="ngModel"
                ></textarea>
                <div class="textarea-footer">
                  <span class="char-counter" [class.warning]="formData.message.length > 4500" [class.error]="formData.message.length >= 5000">
                    {{ formData.message.length }}/5000
                  </span>
                  @if (messageInput.touched && messageInput.errors?.['minlength']) {
                    <span class="field-error">Mensagem deve ter pelo menos 10 caracteres</span>
                  }
                </div>
              </div>

              <button type="submit" class="submit-btn" [disabled]="submitting()">
                @if (submitting()) {
                  <span class="spinner"></span>
                  Enviando...
                } @else {
                  <span class="material-symbols-outlined">send</span>
                  Enviar Mensagem
                }
              </button>

              @if (submitSuccess()) {
                <div class="success-message">
                  <span class="material-symbols-outlined">check_circle</span>
                  Mensagem enviada com sucesso! Retornaremos em breve.
                </div>
              }

              @if (submitError()) {
                <div class="error-message">
                  <span class="material-symbols-outlined">error</span>
                  {{ submitError() }}
                </div>
              }
            </form>
          </div>

          <!-- Contact Info Sidebar -->
          <aside class="contact-sidebar">
            <div class="info-card">
              <h3>Outras formas de contato</h3>
              
              @if (contactEmail()) {
                <div class="info-item">
                  <span class="material-symbols-outlined">mail</span>
                  <div>
                    <strong>Email</strong>
                    <a [href]="'mailto:' + contactEmail()">{{ contactEmail() }}</a>
                  </div>
                </div>
              }

              @if (contactPhone()) {
                <div class="info-item">
                  <span class="material-symbols-outlined">phone</span>
                  <div>
                    <strong>Telefone</strong>
                    <a [href]="'tel:' + contactPhone()">{{ contactPhone() }}</a>
                  </div>
                </div>
              }

              @if (contactAddress()) {
                <div class="info-item">
                  <span class="material-symbols-outlined">location_on</span>
                  <div>
                    <strong>Endereço</strong>
                    <span>{{ contactAddress() }}</span>
                  </div>
                </div>
              }
            </div>

            <div class="info-card social">
              <h3>Siga-nos nas redes</h3>
              <div class="social-links">
                @if (socialFacebook().trim()) {
                  <a [href]="socialFacebook()" target="_blank" rel="noopener" class="social-link" aria-label="Facebook">
                    <span class="social-icon" style="-webkit-mask-image: url('/facebook.svg'); mask-image: url('/facebook.svg');"></span>
                  </a>
                }
                @if (socialInstagram().trim()) {
                  <a [href]="socialInstagram()" target="_blank" rel="noopener" class="social-link" aria-label="Instagram">
                    <span class="social-icon" style="-webkit-mask-image: url('/instagram.svg'); mask-image: url('/instagram.svg');"></span>
                  </a>
                }
                @if (socialTwitter().trim()) {
                  <a [href]="socialTwitter()" target="_blank" rel="noopener" class="social-link" aria-label="Twitter">
                    <span class="social-icon" style="-webkit-mask-image: url('/x.svg'); mask-image: url('/x.svg');"></span>
                  </a>
                }
                @if (socialYoutube().trim()) {
                  <a [href]="socialYoutube()" target="_blank" rel="noopener" class="social-link" aria-label="YouTube">
                    <span class="social-icon" style="-webkit-mask-image: url('/youtube.svg'); mask-image: url('/youtube.svg');"></span>
                  </a>
                }
              </div>
            </div>

            <div class="info-card faq">
              <h3>Dúvidas Frequentes</h3>
              <div class="faq-list">
                <details>
                  <summary>Como posso fazer uma parceria?</summary>
                  <p>Selecione "Proposta de parceria" no assunto e descreva sua proposta. Analisaremos e retornaremos em até 48 horas.</p>
                </details>
                <details>
                  <summary>Quanto tempo para responder?</summary>
                  <p>Normalmente respondemos todas as mensagens em até 24 horas úteis.</p>
                </details>
                <details>
                  <summary>Posso sugerir um tema?</summary>
                  <p>Claro! Adoramos sugestões dos leitores. Use a opção "Sugestão de tema" no formulário.</p>
                </details>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  `,
  styles: `
    .contact-page {
      padding: var(--spacing-xl, 2rem) 0;
      min-height: 60vh;
      background: var(--background-color, #f8f9fa);
    }

    .container {
      max-width: var(--container-max-width, 1200px);
      margin: 0 auto;
      padding: 0 var(--spacing-lg, 1.5rem);
    }

    .page-header {
      text-align: center;
      margin-bottom: var(--spacing-xl, 2rem);

      h1 {
        font-size: 2.5rem;
        color: var(--text-color, #1a1a2e);
        margin: 0 0 var(--spacing-sm, 0.5rem);
      }

      .header-line {
        width: 80px;
        height: 4px;
        background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
        margin: 0 auto var(--spacing-md, 1rem);
        border-radius: 2px;
      }

      .header-subtitle {
        color: var(--text-muted, #888);
        font-size: 1.1rem;
        margin: 0;
      }
    }

    .contact-content {
      display: grid;
      grid-template-columns: 1fr 380px;
      gap: var(--spacing-xl, 2rem);
      align-items: start;
    }

    .contact-form-wrapper {
      background: var(--surface-color, white);
      border-radius: var(--border-radius-lg, 12px);
      padding: var(--spacing-xl, 2rem);
      box-shadow: var(--shadow-md, 0 4px 12px rgba(0, 0, 0, 0.1));
    }

    .contact-form {
      .form-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--spacing-md, 1rem);
      }

      .form-group {
        margin-bottom: var(--spacing-lg, 1.5rem);

        label {
          display: block;
          font-weight: 500;
          color: var(--text-color, #1a1a2e);
          margin-bottom: var(--spacing-sm, 0.5rem);
        }

        input, select, textarea {
          width: 100%;
          padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
          border: 1px solid var(--border-color, #e0e0e0);
          border-radius: var(--border-radius-md, 8px);
          font-size: 1rem;
          color: var(--text-color, #1a1a2e);
          background: var(--surface-color, white);
          transition: all var(--transition-normal, 0.2s);

          &:focus {
            outline: none;
            border-color: var(--primary-color, #667eea);
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
          }

          &::placeholder {
            color: var(--text-muted, #888);
          }
        }

        textarea {
          resize: vertical;
          min-height: 150px;
        }

        select {
          cursor: pointer;
        }
      }

      .char-hint {
        font-weight: 400;
        font-size: 0.8rem;
        color: var(--text-muted, #888);
      }

      .field-error {
        display: block;
        font-size: 0.85rem;
        color: var(--error-color, #dc3545);
        margin-top: var(--spacing-xs, 0.25rem);
      }

      .textarea-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: var(--spacing-xs, 0.25rem);
        flex-wrap: wrap;
        gap: var(--spacing-sm, 0.5rem);
      }

      .char-counter {
        font-size: 0.85rem;
        color: var(--text-muted, #888);
        
        &.warning {
          color: var(--warning-color, #ffc107);
        }
        
        &.error {
          color: var(--error-color, #dc3545);
          font-weight: 600;
        }
      }
    }

    .submit-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--spacing-sm, 0.5rem);
      width: 100%;
      padding: var(--spacing-md, 1rem) var(--spacing-lg, 1.5rem);
      background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
      color: white;
      border: none;
      border-radius: var(--border-radius-md, 8px);
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: all var(--transition-normal, 0.2s);

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
      }

      &:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }

      .spinner {
        width: 20px;
        height: 20px;
        border: 2px solid rgba(255, 255, 255, 0.3);
        border-top-color: white;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    }

    .success-message {
      display: flex;
      align-items: center;
      gap: var(--spacing-sm, 0.5rem);
      margin-top: var(--spacing-md, 1rem);
      padding: var(--spacing-md, 1rem);
      background: rgba(40, 167, 69, 0.1);
      border: 1px solid var(--success-color, #28a745);
      border-radius: var(--border-radius-md, 8px);
      color: var(--success-color, #28a745);

      span {
        font-size: 1.5rem;
      }
    }

    .error-message {
      display: flex;
      align-items: center;
      gap: var(--spacing-sm, 0.5rem);
      margin-top: var(--spacing-md, 1rem);
      padding: var(--spacing-md, 1rem);
      background: rgba(220, 53, 69, 0.1);
      border: 1px solid var(--error-color, #dc3545);
      border-radius: var(--border-radius-md, 8px);
      color: var(--error-color, #dc3545);

      span {
        font-size: 1.5rem;
      }
    }

    .contact-sidebar {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-lg, 1.5rem);
    }

    .info-card {
      background: var(--surface-color, white);
      border-radius: var(--border-radius-lg, 12px);
      padding: var(--spacing-lg, 1.5rem);
      box-shadow: var(--shadow-md, 0 4px 12px rgba(0, 0, 0, 0.1));

      h3 {
        font-size: 1.1rem;
        color: var(--text-color, #1a1a2e);
        margin: 0 0 var(--spacing-md, 1rem);
        padding-bottom: var(--spacing-sm, 0.5rem);
        border-bottom: 2px solid var(--primary-color, #667eea);
      }
    }

    .info-item {
      display: flex;
      gap: var(--spacing-md, 1rem);
      padding: var(--spacing-sm, 0.5rem) 0;
      
      &:not(:last-child) {
        border-bottom: 1px solid var(--border-color, #e0e0e0);
        margin-bottom: var(--spacing-sm, 0.5rem);
      }

      span.material-symbols-outlined {
        font-size: 1.5rem;
        color: var(--primary-color, #667eea);
        flex-shrink: 0;
      }

      strong {
        display: block;
        font-size: 0.85rem;
        color: var(--text-muted, #888);
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: var(--spacing-xs, 0.25rem);
      }

      a, span {
        color: var(--text-color, #1a1a2e);
        text-decoration: none;
        font-size: 0.95rem;

        &:hover {
          color: var(--primary-color, #667eea);
        }
      }
    }

    .social-links {
      display: flex;
      gap: var(--spacing-sm, 0.5rem);
      flex-wrap: wrap;
    }

    .social-link {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      background: var(--background-color, #f8f9fa);
      border-radius: var(--border-radius-md, 8px);
      color: var(--text-color, #1a1a2e);
      transition: all var(--transition-normal, 0.2s);

      &:hover {
        background: var(--primary-color, #667eea);
        transform: translateY(-2px);

        .social-icon {
          background-color: white;
        }
      }
    }

    .social-icon {
      display: inline-block;
      width: 24px;
      height: 24px;
      background-color: var(--text-color, #1a1a2e);
      -webkit-mask-size: contain;
      mask-size: contain;
      -webkit-mask-repeat: no-repeat;
      mask-repeat: no-repeat;
      -webkit-mask-position: center;
      mask-position: center;
      transition: background-color var(--transition-normal, 0.2s);
    }

    .faq-list {
      details {
        border-bottom: 1px solid var(--border-color, #e0e0e0);

        &:last-child {
          border-bottom: none;
        }

        summary {
          padding: var(--spacing-sm, 0.5rem) 0;
          cursor: pointer;
          font-weight: 500;
          color: var(--text-color, #1a1a2e);
          transition: color var(--transition-normal, 0.2s);

          &:hover {
            color: var(--primary-color, #667eea);
          }

          &::marker {
            color: var(--primary-color, #667eea);
          }
        }

        p {
          padding: 0 0 var(--spacing-sm, 0.5rem);
          margin: 0;
          font-size: 0.9rem;
          color: var(--text-muted, #888);
          line-height: var(--line-height-base, 1.6);
        }
      }
    }

    @media (max-width: 992px) {
      .contact-content {
        grid-template-columns: 1fr;
      }

      .contact-sidebar {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      }
    }

    @media (max-width: 600px) {
      .page-header h1 {
        font-size: 2rem;
      }

      .contact-form .form-row {
        grid-template-columns: 1fr;
      }

      .contact-sidebar {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class ContactPageComponent implements OnInit {
  private readonly publicApi = inject(PublicApiService);

  // Use domain-based slug resolution
  readonly blogSlug = this.publicApi.getCurrentBlogSlug();
  readonly blogConfig = signal<BlogConfigResponse | null>(null);
  readonly submitting = signal(false);
  readonly submitSuccess = signal(false);

  formData = {
    name: '',
    email: '',
    subject: '',
    message: '',
  };

  // Computed values from config
  readonly contactEmail = computed(() => this.getVariable('--contact-email'));
  readonly contactPhone = computed(() => this.getVariable('--contact-phone'));
  readonly contactAddress = computed(() => this.getVariable('--contact-address'));
  readonly socialFacebook = computed(() => this.getVariable('--social-facebook'));
  readonly socialInstagram = computed(() => this.getVariable('--social-instagram'));
  readonly socialTwitter = computed(() => this.getVariable('--social-twitter'));
  readonly socialYoutube = computed(() => this.getVariable('--social-youtube'));

  ngOnInit(): void {
    this.loadBlogConfig();
  }

  loadBlogConfig(): void {
    this.publicApi.getBlog().subscribe({
      next: (config) => this.blogConfig.set(config),
      error: () => {
        this.publicApi.getBlogConfig(this.blogSlug).subscribe({
          next: (config) => this.blogConfig.set(config),
          error: () => {},
        });
      },
    });
  }

  private getVariable(key: string): string {
    const variables = this.blogConfig()?.variables;
    if (variables && variables[key]) {
      return variables[key];
    }
    return '';
  }

  readonly submitError = signal<string | null>(null);

  submitForm(): void {
    if (!this.formData.name || !this.formData.email || !this.formData.subject || !this.formData.message) {
      return;
    }

    this.submitting.set(true);
    this.submitSuccess.set(false);
    this.submitError.set(null);

    this.publicApi.submitContactMessage(this.blogSlug, this.formData).subscribe({
      next: () => {
        this.submitting.set(false);
        this.submitSuccess.set(true);
        
        // Reset form
        this.formData = {
          name: '',
          email: '',
          subject: '',
          message: '',
        };

        // Hide success message after 5 seconds
        setTimeout(() => this.submitSuccess.set(false), 5000);
      },
      error: (err) => {
        this.submitting.set(false);
        let errorMsg = 'Erro ao enviar mensagem. Tente novamente.';
        
        if (err.status === 429) {
          errorMsg = 'Você atingiu o limite de mensagens. Tente novamente em 24 horas.';
        } else if (err.error?.message) {
          errorMsg = err.error.message;
        }
        
        this.submitError.set(errorMsg);
        setTimeout(() => this.submitError.set(null), 8000);
      }
    });
  }
}
