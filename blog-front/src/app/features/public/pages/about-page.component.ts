import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PublicApiService } from '../../../core/services';
import { BlogConfigResponse } from '../../../core/models';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="about-page">
      <div class="container">
        <div class="page-header">
          <h1>Sobre Nós</h1>
          <div class="header-line"></div>
        </div>

        <div class="about-content">
          <div class="about-text">
            <p class="lead">{{ aboutLead() }}</p>
            
            <div class="about-section">
              <h2>Nossa Missão</h2>
              <p>{{ aboutMission() }}</p>
            </div>

            <div class="about-section">
              <h2>O que fazemos</h2>
              <p>{{ aboutWhatWeDo() }}</p>
            </div>

            <div class="about-section">
              <h2>Por que escolher nosso blog?</h2>
              <ul class="features-list">
                <li>
                  <span class="material-symbols-outlined">verified</span>
                  <div>
                    <strong>Conteúdo de Qualidade</strong>
                    <p>Artigos cuidadosamente pesquisados e escritos por especialistas.</p>
                  </div>
                </li>
                <li>
                  <span class="material-symbols-outlined">thumb_up</span>
                  <div>
                    <strong>Recomendações Honestas</strong>
                    <p>Avaliamos produtos de forma imparcial para ajudar você a tomar as melhores decisões.</p>
                  </div>
                </li>
                <li>
                  <span class="material-symbols-outlined">update</span>
                  <div>
                    <strong>Sempre Atualizado</strong>
                    <p>Conteúdo novo e relevante publicado regularmente.</p>
                  </div>
                </li>
                <li>
                  <span class="material-symbols-outlined">groups</span>
                  <div>
                    <strong>Comunidade Engajada</strong>
                    <p>Faça parte de uma comunidade que compartilha interesses em comum.</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>

          <aside class="about-sidebar">
            <div class="sidebar-card">
              <div class="card-icon">
                <span class="material-symbols-outlined">mail</span>
              </div>
              <h3>Entre em Contato</h3>
              <p>Tem alguma dúvida ou sugestão? Adoraríamos ouvir você!</p>
              <a routerLink="/contato" class="contact-btn">Fale Conosco</a>
            </div>

            <div class="sidebar-card stats">
              <h3>Nossos Números</h3>
              <div class="stats-grid">
                <div class="stat">
                  <span class="stat-value">{{ postsCount() }}+</span>
                  <span class="stat-label">Posts</span>
                </div>
                <div class="stat">
                  <span class="stat-value">{{ productsCount() }}+</span>
                  <span class="stat-label">Produtos</span>
                </div>
                <div class="stat">
                  <span class="stat-value">{{ readersCount() }}</span>
                  <span class="stat-label">Leitores/mês</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  `,
  styles: `
    .about-page {
      padding: var(--spacing-xl, 2rem) 0;
      min-height: 60vh;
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
        margin: 0 auto;
        border-radius: 2px;
      }
    }

    .about-content {
      display: grid;
      grid-template-columns: 1fr 350px;
      gap: var(--spacing-xl, 2rem);
      align-items: start;
    }

    .about-text {
      .lead {
        font-size: 1.25rem;
        color: var(--text-secondary, #666);
        line-height: 1.8;
        margin: 0 0 var(--spacing-xl, 2rem);
        padding-bottom: var(--spacing-xl, 2rem);
        border-bottom: 1px solid var(--border-color, #e0e0e0);
      }
    }

    .about-section {
      margin-bottom: var(--spacing-xl, 2rem);

      h2 {
        font-size: 1.5rem;
        color: var(--text-color, #1a1a2e);
        margin: 0 0 var(--spacing-md, 1rem);
        display: flex;
        align-items: center;
        gap: var(--spacing-sm, 0.5rem);

        &::before {
          content: '';
          width: 4px;
          height: 24px;
          background: var(--primary-color, #667eea);
          border-radius: 2px;
        }
      }

      p {
        color: var(--text-secondary, #666);
        line-height: var(--line-height-base, 1.6);
        margin: 0;
      }
    }

    .features-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: var(--spacing-lg, 1.5rem);

      li {
        display: flex;
        gap: var(--spacing-md, 1rem);
        padding: var(--spacing-md, 1rem);
        background: var(--surface-color, white);
        border-radius: var(--border-radius-md, 8px);
        box-shadow: var(--shadow-sm, 0 2px 8px rgba(0, 0, 0, 0.08));
        transition: all var(--transition-normal, 0.2s);

        &:hover {
          transform: translateX(4px);
          box-shadow: var(--shadow-md, 0 4px 12px rgba(0, 0, 0, 0.1));
        }

        span.material-symbols-outlined {
          font-size: 2rem;
          color: var(--primary-color, #667eea);
          flex-shrink: 0;
        }

        strong {
          display: block;
          color: var(--text-color, #1a1a2e);
          margin-bottom: var(--spacing-xs, 0.25rem);
        }

        p {
          font-size: 0.9rem;
          color: var(--text-muted, #888);
          margin: 0;
        }
      }
    }

    .about-sidebar {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-lg, 1.5rem);
      position: sticky;
      top: calc(var(--header-height, 70px) + var(--spacing-lg, 1.5rem));
    }

    .sidebar-card {
      background: var(--surface-color, white);
      border-radius: var(--border-radius-lg, 12px);
      padding: var(--spacing-lg, 1.5rem);
      box-shadow: var(--shadow-md, 0 4px 12px rgba(0, 0, 0, 0.1));
      text-align: center;

      .card-icon {
        width: 60px;
        height: 60px;
        margin: 0 auto var(--spacing-md, 1rem);
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
        border-radius: var(--border-radius-lg, 12px);

        span {
          font-size: 1.75rem;
          color: white;
        }
      }

      h3 {
        font-size: 1.25rem;
        color: var(--text-color, #1a1a2e);
        margin: 0 0 var(--spacing-sm, 0.5rem);
      }

      p {
        color: var(--text-muted, #888);
        font-size: 0.95rem;
        margin: 0 0 var(--spacing-md, 1rem);
      }

      .contact-btn {
        display: inline-block;
        padding: var(--spacing-sm, 0.5rem) var(--spacing-lg, 1.5rem);
        background: var(--primary-color, #667eea);
        color: white;
        text-decoration: none;
        border-radius: var(--border-radius-md, 8px);
        font-weight: 500;
        transition: all var(--transition-normal, 0.2s);

        &:hover {
          background: var(--secondary-color, #764ba2);
          transform: translateY(-2px);
        }
      }

      &.stats {
        h3 {
          margin-bottom: var(--spacing-lg, 1.5rem);
        }
      }
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: var(--spacing-sm, 0.5rem);
    }

    .stat {
      display: flex;
      flex-direction: column;
      align-items: center;

      .stat-value {
        font-size: 1.5rem;
        font-weight: 700;
        color: var(--primary-color, #667eea);
      }

      .stat-label {
        font-size: 0.75rem;
        color: var(--text-muted, #888);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }

    @media (max-width: 992px) {
      .about-content {
        grid-template-columns: 1fr;
      }

      .about-sidebar {
        position: static;
        flex-direction: row;
        flex-wrap: wrap;

        .sidebar-card {
          flex: 1;
          min-width: 280px;
        }
      }
    }

    @media (max-width: 600px) {
      .page-header h1 {
        font-size: 2rem;
      }

      .about-sidebar {
        flex-direction: column;
      }
    }
  `,
})
export class AboutPageComponent implements OnInit {
  private readonly publicApi = inject(PublicApiService);

  // Use domain-based slug resolution
  readonly blogSlug = this.publicApi.getCurrentBlogSlug();
  readonly blogConfig = signal<BlogConfigResponse | null>(null);

  // Computed content from variables or defaults
  readonly aboutLead = computed(() => 
    this.getVariable('--about-lead') || 
    'Somos um blog dedicado a trazer o melhor conteúdo para você. Nossa equipe trabalha incansavelmente para criar artigos informativos, dicas úteis e recomendações de produtos que fazem a diferença no seu dia a dia.'
  );

  readonly aboutMission = computed(() => 
    this.getVariable('--about-mission') || 
    'Nossa missão é simplificar suas decisões de compra e fornecer informações valiosas que ajudem você a fazer escolhas mais inteligentes. Acreditamos que conhecimento é poder, e queremos compartilhar esse poder com você.'
  );

  readonly aboutWhatWeDo = computed(() => 
    this.getVariable('--about-what-we-do') || 
    'Pesquisamos, testamos e avaliamos produtos e serviços para oferecer recomendações genuínas. Nosso conteúdo é criado com base em experiências reais e análises detalhadas, garantindo que você tenha acesso às melhores informações disponíveis.'
  );

  readonly postsCount = computed(() => this.getVariable('--about-posts-count') || '50');
  readonly productsCount = computed(() => this.getVariable('--about-products-count') || '100');
  readonly readersCount = computed(() => this.getVariable('--about-readers-count') || '10K');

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
}
