import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminApiService } from '../../../core';
import { FileResponse } from '../../../core';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-file-manager',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="files-page">
      <header class="page-header">
        <div>
          <h1>Arquivos</h1>
          <p>Gerencie imagens e arquivos do blog</p>
        </div>
      </header>

      <div class="upload-section">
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
            accept="image/*,.pdf"
            hidden
          />
          <label for="fileInput" class="upload-label">
            <span class="icon material-symbols-outlined">upload</span>
            <span class="text">
              Arraste arquivos aqui ou <strong>clique para selecionar</strong>
            </span>
            <span class="hint">Imagens (JPG, PNG, GIF, WebP) ou PDF • Máx. 20MB</span>
          </label>
        </div>

        @if (uploading()) {
          <div class="upload-progress">
            <div class="spinner"></div>
            <span>Enviando arquivo...</span>
          </div>
        }

        @if (error()) {
          <div class="alert alert-error">{{ error() }}</div>
        }

        @if (success()) {
          <div class="alert alert-success">{{ success() }}</div>
        }
      </div>

      @if (uploadedFile()) {
        <div class="recent-upload">
          <h3>Arquivo Enviado</h3>
          <div class="file-card">
            @if (isImage(uploadedFile()!.mimeType)) {
              <div class="file-preview">
                <img [src]="getFileUrl(uploadedFile()!.fileId)" [alt]="uploadedFile()!.originalName" />
              </div>
            }
            <div class="file-info">
              <p class="file-name">{{ uploadedFile()!.originalName }}</p>
              <p class="file-meta">
                {{ formatFileSize(uploadedFile()!.sizeBytes) }} • 
                {{ uploadedFile()!.mimeType }}
              </p>
              <div class="file-url">
                <label>URL do arquivo:</label>
                <div class="url-copy">
                  <input type="text" [value]="getFileUrl(uploadedFile()!.fileId)" readonly />
                  <button (click)="copyUrl(uploadedFile()!.fileId)"><span class="material-symbols-outlined">content_copy</span> Copiar</button>
                </div>
              </div>
              <div class="file-id">
                <label>ID do arquivo (para posts):</label>
                <div class="url-copy">
                  <input type="text" [value]="uploadedFile()!.fileId" readonly />
                  <button (click)="copyId(uploadedFile()!.fileId)"><span class="material-symbols-outlined">content_copy</span> Copiar</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      <div class="tips-section">
        <h3><span class="material-symbols-outlined">lightbulb</span> Como usar arquivos</h3>
        <ul>
          <li>
            <strong>Imagem Destacada:</strong> Copie o ID do arquivo e cole no campo "ID da Imagem" ao criar/editar um post.
          </li>
          <li>
            <strong>Imagens no Conteúdo:</strong> Use a URL do arquivo no HTML do conteúdo:
            <code>&lt;img src="URL_DO_ARQUIVO" alt="descrição"&gt;</code>
          </li>
          <li>
            <strong>Links:</strong> Use a URL para criar links para downloads de PDFs ou outros arquivos.
          </li>
        </ul>
      </div>
    </div>
  `,
  styles: `
    .files-page {
      padding: 2rem;
      max-width: 900px;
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

    .upload-section {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      margin-bottom: 2rem;
    }

    .drop-zone {
      border: 2px dashed #e0e0e0;
      border-radius: 12px;
      padding: 3rem 2rem;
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
        }

        .text {
          color: #333;
          font-size: 1.1rem;
        }

        .hint {
          color: #888;
          font-size: 0.9rem;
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

      .spinner {
        width: 24px;
        height: 24px;
        border: 3px solid #f3f3f3;
        border-top-color: #667eea;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    }

    .alert {
      padding: 1rem;
      border-radius: 8px;
      margin-top: 1rem;

      &.alert-error {
        background: #fee;
        color: #dc3545;
      }

      &.alert-success {
        background: #d4edda;
        color: #155724;
      }
    }

    .recent-upload {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      margin-bottom: 2rem;

      h3 {
        margin: 0 0 1rem;
        font-size: 1.1rem;
        color: #1a1a2e;
      }
    }

    .file-card {
      display: flex;
      gap: 1.5rem;

      @media (max-width: 600px) {
        flex-direction: column;
      }
    }

    .file-preview {
      flex-shrink: 0;
      width: 200px;
      height: 150px;
      border-radius: 8px;
      overflow: hidden;
      background: #f5f5f5;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .file-info {
      flex: 1;

      .file-name {
        margin: 0 0 0.5rem;
        font-weight: 600;
        color: #1a1a2e;
      }

      .file-meta {
        margin: 0 0 1rem;
        color: #666;
        font-size: 0.9rem;
      }

      .file-url, .file-id {
        margin-bottom: 1rem;

        label {
          display: block;
          margin-bottom: 0.5rem;
          font-size: 0.85rem;
          color: #666;
        }
      }

      .url-copy {
        display: flex;
        gap: 0.5rem;

        input {
          flex: 1;
          padding: 0.5rem;
          border: 1px solid #e0e0e0;
          border-radius: 6px;
          font-size: 0.85rem;
          background: #f8f9fa;
        }

        button {
          padding: 0.5rem 1rem;
          background: #667eea;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          white-space: nowrap;

          &:hover {
            opacity: 0.9;
          }
        }
      }
    }

    .tips-section {
      background: #f8f9fa;
      border-radius: 12px;
      padding: 1.5rem;

      h3 {
        margin: 0 0 1rem;
        font-size: 1rem;
      }

      ul {
        margin: 0;
        padding-left: 1.5rem;

        li {
          margin-bottom: 0.75rem;
          line-height: 1.5;
        }

        code {
          background: #e9ecef;
          padding: 0.2rem 0.4rem;
          border-radius: 4px;
          font-size: 0.85rem;
        }
      }
    }
  `,
})
export class FileManagerComponent {
  private readonly adminApi = inject(AdminApiService);

  readonly uploading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly uploadedFile = signal<FileResponse | null>(null);
  readonly isDragging = signal(false);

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
        this.uploadedFile.set(response);
        this.success.set(`Arquivo "${response.originalName}" enviado com sucesso!`);
      },
      error: (err) => {
        this.uploading.set(false);
        this.error.set(err.error?.message || 'Erro ao enviar arquivo');
      },
    });
  }

  getFileUrl(fileId: string): string {
    return `${environment.apiUrl}/api/v1/files/${fileId}/download`;
  }

  isImage(mimeType: string): boolean {
    return mimeType.startsWith('image/');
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
