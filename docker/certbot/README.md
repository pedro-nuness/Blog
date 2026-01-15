# SSL/TLS Setup with Let's Encrypt

Este diretório contém os certificados SSL gerados pelo Certbot (Let's Encrypt).

## Estrutura

```
certbot/
├── conf/           # Configurações e certificados Let's Encrypt
│   └── live/
│       └── default/
│           ├── fullchain.pem   # Certificado completo
│           └── privkey.pem     # Chave privada
└── www/            # Arquivos para ACME challenge
```

## Primeira Configuração

### 1. Para Desenvolvimento (localhost)

```bash
cd docker
chmod +x init-ssl.sh
./init-ssl.sh localhost
```

Isso cria um certificado auto-assinado para desenvolvimento.

### 2. Para Produção (domínio real)

```bash
# 1. Inicializar com certificados dummy
./init-ssl.sh seudominio.com.br seu@email.com

# 2. Subir os containers
docker-compose up -d

# 3. Obter certificado real do Let's Encrypt
docker-compose run --rm certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  -d seudominio.com.br \
  -d www.seudominio.com.br \
  --email seu@email.com \
  --agree-tos \
  --no-eff-email

# 4. Copiar certificados para o local padrão
cp certbot/conf/live/seudominio.com.br/* certbot/conf/live/default/

# 5. Recarregar nginx
docker-compose exec nginx nginx -s reload
```

## Renovação Automática

O container `certbot` roda em loop verificando e renovando certificados a cada 12 horas.

Para forçar renovação manual:

```bash
docker-compose run --rm certbot renew
docker-compose exec nginx nginx -s reload
```

## Adicionando Novos Domínios

Para adicionar um novo blog/domínio:

```bash
# 1. Obter certificado para o novo domínio
docker-compose run --rm certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  -d novodominio.com.br \
  -d www.novodominio.com.br \
  --email seu@email.com \
  --agree-tos \
  --no-eff-email

# 2. No banco de dados, cadastre o blog com baseUrl apontando para o domínio
# INSERT INTO blogs (slug, name, base_url, status) 
# VALUES ('novo-blog', 'Novo Blog', 'https://novodominio.com.br', 'ACTIVE');

# 3. O Nginx já está configurado para aceitar qualquer domínio (server_name _)
#    O backend resolve o blog automaticamente pelo header X-Blog-Domain
```

## Troubleshooting

### Nginx não inicia (certificados não encontrados)

Execute o script `init-ssl.sh` para criar certificados dummy primeiro.

### Erro "too many certificates already issued"

Let's Encrypt tem limite de 5 certificados por semana. Espere ou use staging:

```bash
docker-compose run --rm certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  -d seudominio.com.br \
  --staging  # Remove depois de testar
```

### Verificar certificado atual

```bash
docker-compose exec nginx openssl x509 -in /etc/letsencrypt/live/default/fullchain.pem -text -noout
```
