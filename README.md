# Sistema de Chamados de TI

Sistema web para abertura e acompanhamento de chamados de suporte técnico. A aplicação permite cadastrar solicitações, acompanhar prioridades e status, pesquisar chamados e atualizar atendimentos.

## Funcionalidades

- Cadastro de chamados com título, descrição, solicitante e prioridade.
- Listagem dos chamados por ordem mais recente.
- Dashboard com quantidade de chamados por status.
- Busca por título, descrição ou solicitante.
- Filtros por status e prioridade.
- Paginação dos resultados.
- Atualização do status diretamente na interface.
- Validação dos dados no backend e no formulário.
- Interface responsiva para desktop e dispositivos móveis.

## Tecnologias

- Node.js
- Express
- PostgreSQL
- JavaScript
- HTML e CSS
- Docker Compose

## Estrutura do projeto

```text
projeto-chamado-ti/
├── public/
│   ├── index.html
│   ├── script.js
│   └── style.css
├── compose.yaml
├── database.sql
├── db.js
├── server.js
├── .env.example
└── package.json
```

## Pré-requisitos

- Node.js 18 ou superior
- npm
- Docker e Docker Compose

## Instalação

Clone o repositório e instale as dependências:

```bash
git clone <url-do-repositorio>
cd projeto-chamado-ti
npm install
```

Crie o arquivo de ambiente a partir do modelo:

```bash
cp .env.example .env
```

Os valores do exemplo são:

```env
POSTGRES_USER=chamados_app
POSTGRES_PASSWORD=12345678
POSTGRES_DB=chamados_t1
```

Em ambiente real, use uma senha própria e não envie o arquivo `.env` para o repositório.

## Banco de dados

Inicie o PostgreSQL:

```bash
docker compose up -d
```

O banco fica disponível em `127.0.0.1:5434`.

O projeto inclui o arquivo [database.sql](database.sql) para criar a estrutura da tabela `chamados`. Importe-o no banco quando necessário:

```bash
docker exec -i projeto-chamado-ti-db-1 psql -U chamados_app -d chamados_t1 < database.sql
```

A tabela possui as seguintes prioridades:

- `baixa`
- `media`
- `alta`
- `urgente`

Os status disponíveis são:

- `aberto`
- `em_andamento`
- `resolvido`
- `fechado`

## Executando o projeto

Com o banco em execução, inicie o servidor:

```bash
node server.js
```

Acesse:

```text
http://localhost:3000
```

Para parar o banco:

```bash
docker compose down
```

Os dados persistem em um volume Docker. Para remover também o volume:

```bash
docker compose down -v
```

## API

### Verificar banco

```http
GET /teste-banco
```

### Criar chamado

```http
POST /chamados
Content-Type: application/json
```

Exemplo de corpo:

```json
{
  "titulo": "Computador sem internet",
  "descricao": "A estação não conecta ao Wi-Fi da recepção.",
  "solicitante": "Maria Silva",
  "prioridade": "alta"
}
```

### Listar chamados

```http
GET /chamados
```

Parâmetros opcionais:

| Parâmetro | Exemplo | Descrição |
|---|---|---|
| `status` | `aberto` | Filtra por status |
| `prioridade` | `urgente` | Filtra por prioridade |
| `busca` | `internet` | Pesquisa em título, descrição e solicitante |
| `pagina` | `1` | Página atual |
| `limite` | `20` | Quantidade por página, até 100 |

Exemplo:

```text
/chamados?status=aberto&prioridade=alta&busca=internet&pagina=1&limite=20
```

A resposta inclui `dados` e `paginacao`:

```json
{
  "dados": [],
  "paginacao": {
    "pagina": 1,
    "limite": 20,
    "total": 0,
    "totalPaginas": 0
  }
}
```

### Resumo por status

```http
GET /chamados/resumo
```

### Atualizar status

```http
PATCH /chamados/:id/status
Content-Type: application/json
```

```json
{
  "status": "resolvido"
}
```

### Editar chamado

```http
PUT /chamados/:id
Content-Type: application/json
```

### Excluir chamado

```http
DELETE /chamados/:id
```

## Arquitetura

O projeto utiliza uma arquitetura simples em camadas:

- `public/`: interface acessada pelo navegador.
- `server.js`: configuração do Express e endpoints HTTP.
- `db.js`: conexão com PostgreSQL usando `pg`.
- `database.sql`: estrutura persistente da tabela.
- `compose.yaml`: infraestrutura local do banco.

## Melhorias futuras

- Autenticação e controle de acesso.
- Perfis de solicitante e técnico.
- Testes automatizados de API e frontend.
- Migrações versionadas do banco.
- Paginação avançada na interface.
- Histórico de alterações dos chamados.
- Organização em controllers, services e repositories.
- Deploy em ambiente de produção.

## Licença

Este projeto está disponível para fins educacionais e pode ser adaptado conforme a necessidade.