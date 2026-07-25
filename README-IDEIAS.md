# 💡 Ideias para futuras funcionalidades

Este arquivo reúne ideias, melhorias e experimentos para as próximas versões do Pomodoro.

As sugestões ainda não representam compromissos de implementação. Elas podem ser discutidas, refinadas, priorizadas ou descartadas conforme o projeto evoluir.

## Status

Use um dos indicadores abaixo para acompanhar cada ideia:

| Indicador | Significado |
| --- | --- |
| 💭 | Ideia inicial |
| 🔎 | Em análise |
| 📋 | Planejada |
| 🚧 | Em desenvolvimento |
| ✅ | Concluída |
| 🧊 | Pausada |
| ❌ | Descartada |

## Prioridades

| Prioridade | Quando usar |
| --- | --- |
| Alta | Melhoria importante para experiência, estabilidade ou acessibilidade |
| Média | Funcionalidade útil, mas não essencial |
| Baixa | Experimento, detalhe visual ou melhoria opcional |

## Backlog

### Experiência do timer

- 💭 **Configuração personalizada dos tempos** — Prioridade: Alta
  - Permitir alterar a duração do foco, pausa curta e pausa longa.
  - Salvar as preferências no navegador.

- 💭 **Controles de som** — Prioridade: Alta
  - Ativar ou desativar os alertas.
  - Ajustar o volume.
  - Escolher entre diferentes sons.

- 💭 **Notificações do navegador** — Prioridade: Alta
  - Avisar quando um ciclo terminar, mesmo com a aba em segundo plano.
  - Solicitar permissão somente quando o usuário ativar a funcionalidade.

- 💭 **Início automático configurável** — Prioridade: Média
  - Permitir escolher se pausas e ciclos de foco começam automaticamente.

- 💭 **Pular o ciclo atual** — Prioridade: Média
  - Avançar manualmente para o próximo modo.
  - Confirmar antes de pular um ciclo em andamento.

### Produtividade

- 💭 **Histórico de sessões** — Prioridade: Alta
  - Registrar ciclos concluídos por dia.
  - Exibir tempo total de foco.
  - Manter os dados localmente.

- 💭 **Relatórios e estatísticas** — Prioridade: Média
  - Visualizar desempenho diário, semanal e mensal.
  - Comparar tempo planejado e realizado.

- 💭 **Sequências de produtividade** — Prioridade: Baixa
  - Contabilizar dias consecutivos em que a meta foi alcançada.

### Salas compartilhadas

- 💭 **Nome dos participantes** — Prioridade: Alta
  - Permitir que cada pessoa escolha um nome.
  - Exibir quem está conectado à sala.

- 💭 **Identificação do anfitrião** — Prioridade: Alta
  - Definir quem pode controlar o timer.
  - Transferir o controle quando o anfitrião sair.

- 💭 **Salas persistentes** — Prioridade: Média
  - Manter salas após reinicializações do servidor.
  - Permitir códigos ou links permanentes.

- 💭 **Link de convite** — Prioridade: Média
  - Entrar em uma sala diretamente por uma URL compartilhável.

- 💭 **Chat ou reações rápidas** — Prioridade: Baixa
  - Enviar mensagens curtas ou emojis sem interromper o foco.

### Personalização

- 💭 **Temas visuais** — Prioridade: Média
  - Adicionar temas claro, escuro e de alto contraste.
  - Manter a identidade desenhada à mão.

- 💭 **Cores personalizadas** — Prioridade: Baixa
  - Permitir escolher as cores de cada modo.

- 💭 **Mais elementos decorativos** — Prioridade: Baixa
  - Criar variações dos rabiscos e ilustrações de fundo.

### Acessibilidade

- 💭 **Preferência por movimento reduzido** — Prioridade: Alta
  - Reduzir animações quando `prefers-reduced-motion` estiver habilitado.

- 💭 **Melhor navegação por teclado** — Prioridade: Alta
  - Revisar a ordem de foco.
  - Adicionar indicadores de foco visíveis.
  - Criar atalhos opcionais para iniciar, pausar e reiniciar.

- 💭 **Leitura do estado por tecnologias assistivas** — Prioridade: Alta
  - Anunciar trocas de modo e conclusão de ciclos.
  - Evitar anunciar a contagem regressiva a cada segundo.

### Aplicativo e infraestrutura

- 💭 **Progressive Web App (PWA)** — Prioridade: Média
  - Permitir instalação no computador e celular.
  - Adicionar ícones e manifesto.

- 💭 **Funcionamento offline** — Prioridade: Média
  - Manter o timer disponível sem conexão.
  - Sincronizar novamente ao recuperar a rede.

- 💭 **Contas de usuário** — Prioridade: Baixa
  - Sincronizar configurações e histórico entre dispositivos.

- 💭 **Testes automatizados** — Prioridade: Alta
  - Testar transições entre modos.
  - Testar o ciclo de quatro focos.
  - Testar sincronização das salas.
