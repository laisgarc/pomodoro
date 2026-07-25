# 🍅 Pomodoro

Um timer Pomodoro colaborativo com visual desenhado à mão, ciclos automáticos e sincronização em tempo real entre amigos.

As propostas para próximas versões estão organizadas em [README-IDEIAS.md](./README-IDEIAS.md).

## Funcionalidades

- Timer de foco de 25 minutos.
- Pausa curta de 5 minutos.
- Pausa longa de 15 minutos.
- Transição automática entre foco e pausa.
- Pausa longa automática após quatro ciclos de foco.
- Indicador circular animado do tempo restante.
- Alerta sonoro ao trocar de modo.
- Tempo e modo atual exibidos no título da aba.
- Salas compartilhadas por código.
- Sincronização do modo, tempo e estado do timer via WebSocket.
- Contagem de ciclos de foco concluídos.
- Interface responsiva construída com Tailwind CSS.

## Ciclo Pomodoro

O primeiro ciclo é iniciado manualmente. Depois disso, os modos seguem automaticamente:

```text
Foco → Pausa curta → Foco → Pausa curta
     → Foco → Pausa curta → Foco → Pausa longa
     → Foco...
```

Ao finalizar um modo, o próximo começa imediatamente. A troca manual de modo pausa o timer.

## Tecnologias

- [Next.js 16](https://nextjs.org/)
- [React 19](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS 4](https://tailwindcss.com/)
- [WebSocket (`ws`)](https://github.com/websockets/ws)

## Pré-requisitos

- Node.js 20 ou mais recente.
- npm.

## Executando localmente

Instale as dependências:

```bash
npm install
```

Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

O projeto utiliza um servidor Node personalizado para servir o Next.js e o endpoint WebSocket `/api/ws` na mesma porta durante o desenvolvimento local.

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o Next.js e o WebSocket em desenvolvimento |
| `npm run build` | Gera o build de produção |
| `npm run start` | Inicia o servidor de produção |
| `npm run lint` | Executa o ESLint |

Para usar outra porta:

```bash
PORT=4000 npm run dev
```

No PowerShell:

```powershell
$env:PORT=4000
npm run dev
```

## Salas compartilhadas

1. Abra o aplicativo.
2. Clique em **Gerar código de sala**.
3. Compartilhe o código de seis caracteres.
4. Em outro navegador ou dispositivo, escolha **Entrar na sala de um amigo**.
5. Informe o mesmo código.

Em produção, salas, presença e estado são compartilhados entre as instâncias da aplicação por Redis. Sem `REDIS_URL`, o servidor utiliza memória local como fallback e só sincroniza participantes conectados à mesma instância.

## Deploy na Vercel

O endpoint `/api/ws` utiliza `experimental_upgradeWebSocket`, da biblioteca oficial `@vercel/functions`.

Para que participantes conectados a diferentes instâncias da Vercel compartilhem a mesma sala, configure um banco Redis:

1. Abra o projeto no painel da Vercel.
2. Acesse **Storage** ou **Marketplace**.
3. Adicione uma integração Redis compatível, como Upstash.
4. Confirme que a variável `REDIS_URL` foi criada para os ambientes desejados.
5. Faça um novo deploy.

Também é possível cadastrar a variável manualmente:

```text
REDIS_URL=rediss://usuario:senha@host:porta
```

Não exponha essa variável no cliente e não use o prefixo `NEXT_PUBLIC_`.

Conexões WebSocket da Vercel são encerradas quando a Function atinge sua duração máxima. O cliente reconecta automaticamente, entra novamente na sala e utiliza atraso exponencial entre tentativas.

## Testando o final de um ciclo

Para não precisar esperar 25 minutos, altere temporariamente as durações em:

```text
src/components/pomodoro/pomodoro-config.ts
```

Exemplo:

```ts
export const DURATIONS: Record<TimerMode, number> = {
  pomodoro: 10,
  short: 5,
  long: 10,
};
```

Salve o arquivo, selecione o modo novamente ou reinicie o timer e clique em **Iniciar**. Restaure os valores originais depois do teste.

> Evite realizar esse teste dentro de uma sala compartilhada, pois o estado recebido de outro participante pode substituir a duração local.

## Estrutura principal

```text
src/
├── app/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
└── components/
    ├── pomodoro/
    │   ├── DoodleBackground/
    │   ├── ModeSelector/
    │   ├── PomodoroApp/
    │   │   ├── index.tsx
    │   │   └── PomodoroApp.hook.tsx
    │   ├── SharedRoomCard/
    │   ├── TimerCard/
    │   │   ├── index.tsx
    │   │   └── TimerCard.hook.tsx
    │   └── pomodoro-config.ts
    └── ui/
        ├── DoodleButton/
        └── DoodleCard/
```

Os componentes visuais ficam em seus próprios diretórios e são exportados por `index.tsx`. Estados, efeitos e funções auxiliares de componentes são organizados em arquivos `NomeDoComponente.hook.tsx`.

## Build de produção

```bash
npm run build
npm run start
```

O servidor de produção utiliza a variável de ambiente `PORT` quando definida e, por padrão, inicia na porta `3000`.

Na Vercel, o `server.mjs` não é utilizado: o Next.js é servido pela plataforma e o WebSocket é tratado pela Route Handler `src/app/api/ws/route.ts`.
