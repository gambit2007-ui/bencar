# ROBERTO AUTOS - Gestao de Veiculos

Sistema para controle de estoque, clientes, vendas, despesas e checklists.

## Requisitos

- Node.js 20+
- Projeto Supabase configurado

## Configuração

1. Instale dependências:
   `npm install`
2. Crie `.env.local` com:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. (Opcional) Para proteger as rotas do `server.ts`, configure:
   - `SERVER_API_KEY`
   - `MAX_UPLOAD_SIZE_MB`
   - `MAX_UPLOAD_FILES`
   - `MAX_JSON_SIZE`

## Executar

- Desenvolvimento (server + Vite middleware): `npm run dev`
- Build frontend: `npm run build`
- Checagem de tipos: `npm run lint`

## Segurança

- Não versione `.env*`, banco local e uploads.
- Envie `x-api-key` nas rotas `/api/*` apenas quando `SERVER_API_KEY` estiver definido.
