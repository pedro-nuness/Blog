import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiService } from '../../../core';
import { FileResponse, PageResponse } from '../../../core';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-file-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="files-page">
      <header class="page-header">
        <div>
          <h1>Gerenciador de Arquivos</h1>
          <p>Upload, visualização e gerenciamento de imagens e arquivos</p>
        </div>
      </header>

      <!-- Upload Section -->
      <section class="upload-section card">
        <h2><span class="material-symbols-outlined">cloud_upload</span> Upload de Arquivo</h2>
        <div 
          class="drop-zone" 
          [class.dragover]="isDragging()"
          (dragover)="onDragOver($event)"
          (dragleave)="onDragLeave($event)"
          (drop)="onDrop($event)"
        >
          <input
            type="file"
            id="fileInput"
            (change)="onFileSelected($event)"
            accept="image/*,.pdf,.ico"
            hidden
          />
          <label for="fileInput" class="upload-label">
            <span class="icon material-symbols-outlined">upload_file</span>
            <span class="text">
              Arraste arquivos aqui ou <strong>clique para selecionar</strong>
            </span>
            <span class="hint">Imagens (JPG, PNG, GIF, WebP, SVG, ICO) ou PDF • Máx. 20MB</span>
          </label>
        </div>

        @if (uploading()) {
          <div class="upload-progress">
            <div class="spinner"></div>
            <span>Enviando arquivo...</span>
          </div>
        }
      </section>

      <!-- Alerts -->
      @if (error()) {
        <div class="alert alert-error">
          <span class="material-symbols-outlined">error</span>
          {{ error() }}
        </div>
      }

      @if (success()) {
        <div class="alert alert-success">
          <span class="material-symbols-outlined">check_circle</span>
          {{ success() }}
        </div>
      }

      <!-- Files Grid Section -->
      <section class="files-section card">
        <div class="section-header">
          <h2><span class="material-symbols-outlined">folder_open</span> Arquivos ({{ totalElements() }})</h2>
          <div class="filters">
            <div class="search-box">
              <span class="material-symbols-outlined">search</span>
              <input 
                type="text" 
                placeholder="Buscar por nome..." 
                [(ngModel)]="searchQuery"
                (ngModelChange)="onSearchChange()"
              />
            </div>
            <select [(ngModel)]="typeFilter" (ngModelChange)="onFilterChange()">
              <option value="">Todos os tipos</option>
              <option value="image">Imagens</option>
              <option value="application/pdf">PDFs</option>
              <option value="video">Vídeos</option>
            </select>
          </div>
        </div>

        @if (loading()) {
          <div class="loading-state">
            <div class="spinner"></div>
            <span>Carregando arquivos...</span>
          </div>
        } @else if (files().length === 0) {
          <div class="empty-state">
            <span class="material-symbols-outlined">folder_off</span>
            <p>Nenhum arquivo encontrado</p>
          </div>
        } @else {
          <div class="files-grid">
            @for (file of files(); track file.fileId) {
              <div class="file-card" [class.selected]="selectedFile()?.fileId === file.fileId">
                <div class="file-preview" (click)="selectFile(file)">
                  @if (isImage(file.mimeType)) {
                    <img [src]="getFileUrl(file.fileId)" [alt]="file.originalName" loading="lazy" />
                  } @else if (isPdf(file.mimeType)) {
                    <div class="file-icon pdf">
                      <span class="material-symbols-outlined">picture_as_pdf</span>
                    </div>
                  } @else if (isVideo(file.mimeType)) {
                    <div class="file-icon video">
                      <span class="material-symbols-outlined">movie</span>
                    </div>
                  } @else {
                    <div class="file-icon">
                      <span class="material-symbols-outlined">description</span>
                    </div>
                  }
                </div>
                <div class="file-details">
                  <p class="file-name" [title]="file.originalName">{{ file.originalName }}</p>
                  <p class="file-meta">{{ formatFileSize(file.sizeBytes) }}</p>
                </div>
                <div class="file-actions">
                  <button class="btn-icon" title="Copiar URL" (click)="copyUrl(file.fileId)">
                    <span class="material-symbols-outlined">link</span>
                  </button>
                  <button class="btn-icon" title="Copiar ID" (click)="copyId(file.fileId)">
                    <span class="material-symbols-outlined">content_copy</span>
                  </button>
                  <button class="btn-icon danger" title="Excluir" (click)="confirmDelete(file)">
                    <span class="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </div>
            }
          </div>

          <!-- Pagination -->
          @if (totalPages() > 1) {
            <div class="pagination">
              <button 
                class="btn-page" 
                [disabled]="currentPage() === 0"
                (click)="goToPage(currentPage() - 1)"
              >
                <span class="material-symbols-outlined">chevron_left</span>
              </button>
              <span class="page-info">
                Página {{ currentPage() + 1 }} de {{ totalPages() }}
              </span>
              <button 
                class="btn-page" 
                [disabled]="currentPage() >= totalPages() - 1"
                (click)="goToPage(currentPage() + 1)"
              >
                <span class="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
          }
        }
      </section>

      <!-- Selected File Details -->
      @if (selectedFile()) {
        <section class="details-section card">
          <div class="details-header">
            <h2><span class="material-symbols-outlined">info</span> Detalhes do Arquivo</h2>
            <button class="btn-close" (click)="selectedFile.set(null)">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>
          <div class="details-content">
            <div class="details-preview">
              @if (isImage(selectedFile()!.mimeType)) {
                <img [src]="getFileUrl(selectedFile()!.fileId)" [alt]="selectedFile()!.originalName" />
              } @else if (isPdf(selectedFile()!.mimeType)) {
                <div class="file-icon large pdf">
                  <span class="material-symbols-outlined">picture_as_pdf</span>
                </div>
              } @else if (isVideo(selectedFile()!.mimeType)) {
                <video [src]="getFileUrl(selectedFile()!.fileId)" controls></video>
              } @else {
                <div class="file-icon large">
                  <span class="material-symbols-outlined">description</span>
                </div>
              }
            </div>
            <div class="details-info">
              <div class="info-row">
                <label>Nome:</label>
                <span>{{ selectedFile()!.originalName }}</span>
              </div>
              <div class="info-row">
                <label>Tipo:</label>
                <span>{{ selectedFile()!.mimeType }}</span>
              </div>
              <div class="info-row">
                <label>Tamanho:</label>
                <span>{{ formatFileSize(selectedFile()!.sizeBytes) }}</span>
              </div>
              <div class="info-row">
                <label>Enviado em:</label>
                <span>{{ selectedFile()!.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
              </div>
              
              <div class="copy-fields">
                <div class="copy-field">
                  <label>URL do arquivo:</label>
                  <div class="copy-input">
                    <input type="text" [value]="getFileUrl(selectedFile()!.fileId)" readonly />
                    <button (click)="copyUrl(selectedFile()!.fileId)">
                      <span class="material-symbols-outlined">content_copy</span>
                    </button>
                  </div>
                </div>
                <div class="copy-field">
                  <label>ID (para formulários):</label>
                  <div class="copy-input">
                    <input type="text" [value]="selectedFile()!.fileId" readonly />
                    <button (click)="copyId(selectedFile()!.fileId)">
                      <span class="material-symbols-outlined">content_copy</span>
                    </button>
                  </div>
                </div>
              </div>

              <div class="details-actions">
                <a 
                  [href]="getFileUrl(selectedFile()!.fileId)" 
                  target="_blank" 
                  class="btn btn-primary"
                >
                  <span class="material-symbols-outlined">open_in_new</span>
                  Abrir
                </a>
                <button class="btn btn-danger" (click)="confirmDelete(selectedFile()!)">
                  <span class="material-symbols-outlined">delete</span>
                  Excluir
                </button>
              </div>
            </div>
          </div>
        </section>
      }

      <!-- Delete Confirmation Modal -->
      @if (fileToDelete()) {
        <div class="modal-overlay" (click)="fileToDelete.set(null)">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Confirmar Exclusão</h3>
            </div>
            <div class="modal-body">
              <p>Tem certeza que deseja excluir o arquivo <strong>{{ fileToDelete()!.originalName }}</strong>?</p>
              <p class="warning">Esta ação não pode ser desfeita. Se este arquivo está sendo usado em posts ou categorias, ele deixará de aparecer.</p>
            </div>
            <div class="modal-actions">
              <button class="btn btn-secondary" (click)="fileToDelete.set(null)">Cancelar</button>
              <button class="btn btn-danger" (click)="deleteFile()" [disabled]="deleting()">
                @if (deleting()) {
                  <div class="spinner small"></div>
                } @else {
                  <span class="material-symbols-outlined">delete</span>
                }
                Excluir
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .files-page {
      padding: 2rem;
      max-width: 1400px;
    }

    .page-header {
      margin-bottom: 2rem;

      h1 {
        margin: 0 0 0.25rem;
        font-size: 1.75rem;
        color: #1a1a2e;
      }

      p {
        margin: 0;
        color: #666;
      }
    }

    .card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      margin-bottom: 1.5rem;

      h2 {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin: 0 0 1rem;
        font-size: 1.1rem;
        color: #1a1a2e;

        .material-symbols-outlined {
          font-size: 1.25rem;
          color: #667eea;
        }
      }
    }

    /* Upload Section */
    .drop-zone {
      border: 2px dashed #e0e0e0;
      border-radius: 12px;
      padding: 2.5rem 2rem;
      text-align: center;
      transition: all 0.2s;
      cursor: pointer;

      &:hover, &.dragover {
        border-color: #667eea;
        background: rgba(102, 126, 234, 0.05);
      }

      .upload-label {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.75rem;
        cursor: pointer;

        .icon {
          font-size: 3rem;
          color: #667eea;
        }

        .text {
          color: #333;
          font-size: 1rem;
        }

        .hint {
          color: #888;
          font-size: 0.85rem;
        }
      }
    }

    .upload-progress {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      padding: 1rem;
      margin-top: 1rem;
    }

    /* Alerts */
    .alert {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1rem 1.25rem;
      border-radius: 8px;
      margin-bottom: 1rem;

      .material-symbols-outlined {
        font-size: 1.25rem;
      }

      &.alert-error {
        background: #fee2e2;
        color: #dc2626;
      }

      &.alert-success {
        background: #dcfce7;
        color: #16a34a;
      }
    }

    /* Files Section */
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.5rem;

      h2 {
        margin: 0;
      }
    }

    .filters {
      display: flex;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .search-box {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
      background: #f8f9fa;
      border: 1px solid #e0e0e0;
      border-radius: 8px;

      .material-symbols-outlined {
        color: #888;
        font-size: 1.25rem;
      }

      input {
        border: none;
        background: none;
        outline: none;
        font-size: 0.9rem;
        width: 200px;
      }
    }

    select {
      padding: 0.5rem 1rem;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      background: #f8f9fa;
      font-size: 0.9rem;
      cursor: pointer;
    }

    .loading-state, .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      padding: 3rem;
      color: #888;

      .material-symbols-outlined {
        font-size: 3rem;
        opacity: 0.5;
      }
    }

    .files-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 1rem;
    }

    .file-card {
      background: #f8f9fa;
      border-radius: 10px;
      overflow: hidden;
      transition: all 0.2s;
      border: 2px solid transparent;

      &:hover {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      }

      &.selected {
        border-color: #667eea;
      }
    }

    .file-preview {
      height: 140px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #eee;
      cursor: pointer;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      video {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .file-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      background: #f0f0f0;

      .material-symbols-outlined {
        font-size: 3rem;
        color: #888;
      }

      &.pdf .material-symbols-outlined {
        color: #dc2626;
      }

      &.video .material-symbols-outlined {
        color: #7c3aed;
      }

      &.large {
        width: 200px;
        height: 200px;
        border-radius: 12px;

        .material-symbols-outlined {
          font-size: 5rem;
        }
      }
    }

    .file-details {
      padding: 0.75rem;

      .file-name {
        margin: 0 0 0.25rem;
        font-size: 0.85rem;
        font-weight: 500;
        color: #333;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .file-meta {
        margin: 0;
        font-size: 0.75rem;
        color: #888;
      }
    }

    .file-actions {
      display: flex;
      justify-content: center;
      gap: 0.25rem;
      padding: 0.5rem;
      border-top: 1px solid #e0e0e0;
    }

    .btn-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border: none;
      border-radius: 6px;
      background: transparent;
      cursor: pointer;
      transition: all 0.2s;

      .material-symbols-outlined {
        font-size: 1.1rem;
        color: #666;
      }

      &:hover {
        background: #e0e0e0;
      }

      &.danger:hover {
        background: #fee2e2;
        
        .material-symbols-outlined {
          color: #dc2626;
        }
      }
    }

    /* Pagination */
    .pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      padding-top: 1.5rem;
      margin-top: 1.5rem;
      border-top: 1px solid #eee;
    }

    .btn-page {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      background: white;
      cursor: pointer;
      transition: all 0.2s;

      &:hover:not(:disabled) {
        background: #f0f0f0;
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .page-info {
      font-size: 0.9rem;
      color: #666;
    }

    /* Details Section */
    .details-section {
      .details-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;

        h2 {
          margin: 0;
        }
      }

      .btn-close {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        border: none;
        border-radius: 6px;
        background: #f0f0f0;
        cursor: pointer;

        &:hover {
          background: #e0e0e0;
        }
      }
    }

    .details-content {
      display: flex;
      gap: 2rem;

      @media (max-width: 768px) {
        flex-direction: column;
      }
    }

    .details-preview {
      flex-shrink: 0;

      img {
        max-width: 300px;
        max-height: 300px;
        border-radius: 12px;
        object-fit: contain;
      }

      video {
        max-width: 300px;
        border-radius: 12px;
      }
    }

    .details-info {
      flex: 1;
    }

    .info-row {
      display: flex;
      margin-bottom: 0.75rem;

      label {
        width: 100px;
        font-weight: 500;
        color: #666;
      }

      span {
        flex: 1;
        color: #333;
        word-break: break-all;
      }
    }

    .copy-fields {
      margin-top: 1.5rem;
    }

    .copy-field {
      margin-bottom: 1rem;

      label {
        display: block;
        margin-bottom: 0.5rem;
        font-size: 0.85rem;
        color: #666;
      }
    }

    .copy-input {
      display: flex;
      gap: 0.5rem;

      input {
        flex: 1;
        padding: 0.5rem 0.75rem;
        border: 1px solid #e0e0e0;
        border-radius: 6px;
        font-size: 0.85rem;
        background: #f8f9fa;
      }

      button {
        padding: 0.5rem;
        border: none;
        border-radius: 6px;
        background: #667eea;
        color: white;
        cursor: pointer;

        &:hover {
          opacity: 0.9;
        }
      }
    }

    .details-actions {
      display: flex;
      gap: 0.75rem;
      margin-top: 1.5rem;
    }

    /* Buttons */
    .btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.6rem 1.25rem;
      border: none;
      border-radius: 8px;
      font-size: 0.9rem;
      font-weight: 500;
      cursor: pointer;
      text-decoration: none;
      transition: all 0.2s;

      .material-symbols-outlined {
        font-size: 1.1rem;
      }

      &.btn-primary {
        background: #667eea;
        color: white;

        &:hover {
          background: #5a6fd6;
        }
      }

      &.btn-secondary {
        background: #f0f0f0;
        color: #333;

        &:hover {
          background: #e0e0e0;
        }
      }

      &.btn-danger {
        background: #dc2626;
        color: white;

        &:hover {
          background: #b91c1c;
        }
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    /* Modal */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }

    .modal {
      background: white;
      border-radius: 16px;
      width: 90%;
      max-width: 450px;
      overflow: hidden;
    }

    .modal-header {
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid #eee;

      h3 {
        margin: 0;
        font-size: 1.1rem;
      }
    }

    .modal-body {
      padding: 1.5rem;

      p {
        margin: 0 0 1rem;
      }

      .warning {
        font-size: 0.9rem;
        color: #dc2626;
        background: #fee2e2;
        padding: 0.75rem;
        border-radius: 8px;
      }
    }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      padding: 1rem 1.5rem;
      border-top: 1px solid #eee;
      background: #f8f9fa;
    }

    /* Spinner */
    .spinner {
      width: 24px;
      height: 24px;
      border: 3px solid #f3f3f3;
      border-top-color: #667eea;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;

      &.small {
        width: 16px;
        height: 16px;
        border-width: 2px;
      }
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `,
})
export class FileManagerComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  // Upload state
  readonly uploading = signal(false);
  readonly isDragging = signal(false);

  // Files state
  readonly files = signal<FileResponse[]>([]);
  readonly loading = signal(false);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly currentPage = signal(0);
  readonly pageSize = 20;

  // Filters
  searchQuery = '';
  typeFilter = '';
  private searchTimeout: any;

  // Selection
  readonly selectedFile = signal<FileResponse | null>(null);

  // Delete
  readonly fileToDelete = signal<FileResponse | null>(null);
  readonly deleting = signal(false);

  // Messages
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  ngOnInit(): void {
    this.loadFiles();
  }

  loadFiles(): void {
    this.loading.set(true);
    this.error.set(null);

    this.adminApi.getFiles(
      this.currentPage(),
      this.pageSize,
      this.searchQuery || undefined,
      this.typeFilter || undefined
    ).subscribe({
      next: (response) => {
        this.files.set(response.content);
        this.totalElements.set(response.totalElements);
        this.totalPages.set(response.totalPages);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.message || 'Erro ao carregar arquivos');
      },
    });
  }

  onSearchChange(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.currentPage.set(0);
      this.loadFiles();
    }, 300);
  }

  onFilterChange(): void {
    this.currentPage.set(0);
    this.loadFiles();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    this.loadFiles();
  }

  // Upload methods
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.uploadFile(files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.uploadFile(input.files[0]);
      input.value = '';
    }
  }

  uploadFile(file: File): void {
    const maxSize = 20 * 1024 * 1024; // 20MB
    if (file.size > maxSize) {
      this.error.set('Arquivo muito grande. Máximo permitido: 20MB');
      return;
    }

    this.uploading.set(true);
    this.error.set(null);
    this.success.set(null);

    this.adminApi.uploadFile(file).subscribe({
      next: (response) => {
        this.uploading.set(false);
        this.success.set(`Arquivo "${response.originalName}" enviado com sucesso!`);
        this.selectedFile.set(response);
        // Reload to show the new file at the top
        this.currentPage.set(0);
        this.loadFiles();
        setTimeout(() => this.success.set(null), 3000);
      },
      error: (err) => {
        this.uploading.set(false);
        this.error.set(err.error?.message || 'Erro ao enviar arquivo');
      },
    });
  }

  // Selection
  selectFile(file: FileResponse): void {
    this.selectedFile.set(file);
  }

  // Delete
  confirmDelete(file: FileResponse): void {
    this.fileToDelete.set(file);
  }

  deleteFile(): void {
    const file = this.fileToDelete();
    if (!file) return;

    this.deleting.set(true);

    this.adminApi.deleteFile(file.fileId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.fileToDelete.set(null);
        this.success.set(`Arquivo "${file.originalName}" excluído com sucesso!`);
        
        // Clear selection if deleted file was selected
        if (this.selectedFile()?.fileId === file.fileId) {
          this.selectedFile.set(null);
        }
        
        // Reload files
        this.loadFiles();
        setTimeout(() => this.success.set(null), 3000);
      },
      error: (err) => {
        this.deleting.set(false);
        this.error.set(err.error?.message || 'Erro ao excluir arquivo');
      },
    });
  }

  // Utilities
  getFileUrl(fileId: string): string {
    return `${environment.apiUrl}/api/v1/files/${fileId}/download`;
  }

  isImage(mimeType: string): boolean {
    return mimeType.startsWith('image/');
  }

  isPdf(mimeType: string): boolean {
    return mimeType === 'application/pdf';
  }

  isVideo(mimeType: string): boolean {
    return mimeType.startsWith('video/');
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  copyUrl(fileId: string): void {
    navigator.clipboard.writeText(this.getFileUrl(fileId));
    this.success.set('URL copiada!');
    setTimeout(() => this.success.set(null), 2000);
  }

  copyId(fileId: string): void {
    navigator.clipboard.writeText(fileId);
    this.success.set('ID copiado!');
    setTimeout(() => this.success.set(null), 2000);
  }
}
