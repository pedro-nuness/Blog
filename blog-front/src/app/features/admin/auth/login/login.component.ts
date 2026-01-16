import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services';

type LoginStep = 'credentials' | 'totp-verify' | 'totp-setup';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="login-container">
      <div class="login-card">
        <!-- Header -->
        <div class="login-header">
          @switch (step()) {
            @case ('credentials') {
              <h1><span class="material-symbols-outlined">lock</span> Admin</h1>
              <p>Entre com suas credenciais</p>
            }
            @case ('totp-verify') {
              <h1><span class="material-symbols-outlined">security</span> Verificação 2FA</h1>
              <p>Digite o código do seu autenticador</p>
            }
            @case ('totp-setup') {
              <h1><span class="material-symbols-outlined">qr_code_2</span> Configurar 2FA</h1>
              <p>Configure a autenticação em duas etapas</p>
            }
          }
        </div>

        <!-- Credentials Form -->
        @if (step() === 'credentials') {
          <form [formGroup]="loginForm" (ngSubmit)="onLoginSubmit()">
            <div class="form-group">
              <label for="email">E-mail</label>
              <input
                type="email"
                id="email"
                formControlName="email"
                placeholder="seu@email.com"
                [class.invalid]="isFieldInvalid(loginForm, 'email')"
              />
              @if (isFieldInvalid(loginForm, 'email')) {
                <span class="error-message">E-mail inválido</span>
              }
            </div>

            <div class="form-group">
              <label for="password">Senha</label>
              <input
                type="password"
                id="password"
                formControlName="password"
                placeholder="••••••••"
                [class.invalid]="isFieldInvalid(loginForm, 'password')"
              />
              @if (isFieldInvalid(loginForm, 'password')) {
                <span class="error-message">Senha deve ter no mínimo 6 caracteres</span>
              }
            </div>

            @if (error()) {
              <div class="alert alert-error">
                {{ error() }}
              </div>
            }

            <button type="submit" [disabled]="loading()" class="btn-submit">
              @if (loading()) {
                <span class="spinner-small"></span>
                Entrando...
              } @else {
                Entrar
              }
            </button>
          </form>
        }

        <!-- TOTP Verify Form -->
        @if (step() === 'totp-verify') {
          <form [formGroup]="totpForm" (ngSubmit)="onTotpVerifySubmit()">
            <div class="totp-info">
              <p>Abra o aplicativo autenticador e digite o código de 6 dígitos.</p>
              <p class="email-display">{{ authService.totpEmail() }}</p>
            </div>

            <div class="form-group">
              <label for="totp-code">Código</label>
              <input
                type="text"
                id="totp-code"
                formControlName="code"
                placeholder="000000"
                maxlength="6"
                autocomplete="one-time-code"
                [class.invalid]="isFieldInvalid(totpForm, 'code')"
                class="totp-input"
              />
              @if (isFieldInvalid(totpForm, 'code')) {
                <span class="error-message">Digite o código de 6 dígitos</span>
              }
            </div>

            @if (error()) {
              <div class="alert alert-error">
                {{ error() }}
              </div>
            }

            <button type="submit" [disabled]="loading()" class="btn-submit">
              @if (loading()) {
                <span class="spinner-small"></span>
                Verificando...
              } @else {
                Verificar
              }
            </button>

            <button type="button" class="btn-back" (click)="goBack()">
              ← Voltar ao login
            </button>
          </form>
        }

        <!-- TOTP Setup Form -->
        @if (step() === 'totp-setup') {
          <div class="totp-setup">
            <div class="setup-instructions">
              <p><strong>Autenticação obrigatória</strong></p>
              <p>Para sua segurança, configure a autenticação em duas etapas usando um aplicativo como:</p>
              <ul>
                <li>Google Authenticator</li>
                <li>Microsoft Authenticator</li>
                <li>Authy</li>
              </ul>
            </div>

            @if (authService.qrCodeDataUrl()) {
              <div class="qr-code-container">
                <img [src]="authService.qrCodeDataUrl()" alt="QR Code para autenticador" class="qr-code" />
              </div>
            }

            <div class="manual-key">
              <p>Ou digite manualmente:</p>
              <code>{{ authService.manualEntryKey() }}</code>
            </div>

            <form [formGroup]="totpForm" (ngSubmit)="onTotpSetupSubmit()">
              <div class="form-group">
                <label for="setup-code">Código de verificação</label>
                <input
                  type="text"
                  id="setup-code"
                  formControlName="code"
                  placeholder="000000"
                  maxlength="6"
                  autocomplete="one-time-code"
                  [class.invalid]="isFieldInvalid(totpForm, 'code')"
                  class="totp-input"
                />
                @if (isFieldInvalid(totpForm, 'code')) {
                  <span class="error-message">Digite o código de 6 dígitos do autenticador</span>
                }
              </div>

              @if (error()) {
                <div class="alert alert-error">
                  {{ error() }}
                </div>
              }

              <button type="submit" [disabled]="loading()" class="btn-submit">
                @if (loading()) {
                  <span class="spinner-small"></span>
                  Configurando...
                } @else {
                  Concluir Configuração
                }
              </button>

              <button type="button" class="btn-back" (click)="goBack()">
                ← Cancelar
              </button>
            </form>
          </div>
        }

        <div class="login-footer">
          <a routerLink="/">← Voltar ao blog</a>
        </div>
      </div>
    </div>
  `,
  styles: `
    .login-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 1rem;
    }

    .login-card {
      background: white;
      border-radius: 16px;
      padding: 2.5rem;
      width: 100%;
      max-width: 420px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
    }

    .login-header {
      text-align: center;
      margin-bottom: 2rem;

      h1 {
        font-size: 1.75rem;
        margin: 0 0 0.5rem;
        color: #1a1a2e;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;

        .material-symbols-outlined {
          font-size: 1.75rem;
        }
      }

      p {
        color: #666;
        margin: 0;
      }
    }

    .form-group {
      margin-bottom: 1.5rem;

      label {
        display: block;
        margin-bottom: 0.5rem;
        font-weight: 500;
        color: #333;
      }

      input {
        width: 100%;
        padding: 0.875rem 1rem;
        border: 2px solid #e0e0e0;
        border-radius: 8px;
        font-size: 1rem;
        transition: border-color 0.2s;
        box-sizing: border-box;

        &:focus {
          outline: none;
          border-color: #667eea;
        }

        &.invalid {
          border-color: #dc3545;
        }
      }

      .error-message {
        display: block;
        color: #dc3545;
        font-size: 0.85rem;
        margin-top: 0.5rem;
      }
    }

    .totp-input {
      font-size: 1.5rem !important;
      text-align: center;
      letter-spacing: 0.5rem;
      font-family: monospace;
    }

    .totp-info {
      text-align: center;
      margin-bottom: 1.5rem;
      
      p {
        color: #666;
        margin: 0 0 0.5rem;
      }

      .email-display {
        font-weight: 600;
        color: #333;
      }
    }

    .totp-setup {
      .setup-instructions {
        background: #f8f9fa;
        border-radius: 8px;
        padding: 1rem;
        margin-bottom: 1.5rem;

        p {
          margin: 0 0 0.5rem;
          color: #333;
        }

        ul {
          margin: 0.5rem 0 0;
          padding-left: 1.25rem;
          color: #666;
          
          li {
            margin-bottom: 0.25rem;
          }
        }
      }

      .qr-code-container {
        text-align: center;
        margin-bottom: 1.5rem;

        .qr-code {
          max-width: 200px;
          border: 4px solid #f0f0f0;
          border-radius: 8px;
        }
      }

      .manual-key {
        text-align: center;
        margin-bottom: 1.5rem;
        
        p {
          color: #666;
          font-size: 0.9rem;
          margin-bottom: 0.5rem;
        }

        code {
          display: block;
          background: #f8f9fa;
          padding: 0.75rem;
          border-radius: 8px;
          font-size: 0.9rem;
          letter-spacing: 0.1rem;
          word-break: break-all;
          font-family: monospace;
        }
      }
    }

    .alert {
      padding: 1rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;

      &.alert-error {
        background: #fee;
        color: #dc3545;
        border: 1px solid #fcc;
      }
    }

    .btn-submit {
      width: 100%;
      padding: 1rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: opacity 0.2s, transform 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;

      &:hover:not(:disabled) {
        opacity: 0.9;
        transform: translateY(-1px);
      }

      &:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }
    }

    .btn-back {
      width: 100%;
      padding: 0.75rem;
      background: transparent;
      color: #666;
      border: none;
      font-size: 0.9rem;
      cursor: pointer;
      margin-top: 0.5rem;

      &:hover {
        color: #333;
        text-decoration: underline;
      }
    }

    .spinner-small {
      width: 18px;
      height: 18px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .login-footer {
      text-align: center;
      margin-top: 1.5rem;

      a {
        color: #667eea;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly step = signal<LoginStep>('credentials');

  readonly loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  readonly totpForm: FormGroup = this.fb.group({
    code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6), Validators.pattern(/^\d{6}$/)]],
  });

  isFieldInvalid(form: FormGroup, field: string): boolean {
    const control = form.get(field);
    return !!control && control.invalid && control.touched;
  }

  onLoginSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.authService.login(this.loginForm.value).subscribe({
      next: (response) => {
        this.loading.set(false);
        
        if (response.status === 'SUCCESS') {
          this.router.navigate(['/admin']);
        } else if (response.status === 'TOTP_REQUIRED') {
          this.step.set('totp-verify');
        } else if (response.status === 'TOTP_SETUP_REQUIRED') {
          this.step.set('totp-setup');
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(
          err.error?.message || 'E-mail ou senha inválidos. Tente novamente.'
        );
      },
    });
  }

  onTotpVerifySubmit(): void {
    if (this.totpForm.invalid) {
      this.totpForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.authService.verifyTotp(this.totpForm.value.code).subscribe({
      next: (response) => {
        this.loading.set(false);
        
        if (response.status === 'SUCCESS') {
          this.router.navigate(['/admin']);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(
          err.error?.message || 'Código inválido. Tente novamente.'
        );
        this.totpForm.reset();
      },
    });
  }

  onTotpSetupSubmit(): void {
    if (this.totpForm.invalid) {
      this.totpForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.authService.completeTotpSetup(this.totpForm.value.code).subscribe({
      next: (response) => {
        this.loading.set(false);
        
        if (response.status === 'SUCCESS') {
          this.router.navigate(['/admin']);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(
          err.error?.message || 'Código inválido. Escaneie o QR code novamente e digite o código atual.'
        );
        this.totpForm.reset();
      },
    });
  }

  goBack(): void {
    this.authService.clearTotpState();
    this.step.set('credentials');
    this.error.set(null);
    this.totpForm.reset();
  }
}
