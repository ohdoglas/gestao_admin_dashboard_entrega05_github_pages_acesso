# Entrega 01 — Nivelamento das novas empresas

Atualização do Dashboard de Gestão Administrativa Gamificada com as 4 novas empresas da Aula 04.

## Empresas adicionadas

- Buquês da Vivi
- Doce de Mel
- Carros JDM
- Baddie Beauty

## Alterações principais

- Novas empresas em `data/companies.json`.
- Métricas iniciais e status `Fundação`.
- Rodada de nivelamento em `data/rounds.json`.
- Logos placeholder em `assets/logos/`.
- Sites iniciais demonstrativos em `sites/`.
- Cards do dashboard exibem dono(a) e fase da empresa.

## Importante

Se uma versão anterior já foi aberta no navegador, use: Painel do Professor → Resetar para JSON base.


---

# Entrega 03 — Expansão Massiva da Loja/Estoque

## Objetivo

Expandir a loja para que o sistema deixe de parecer uma lista pequena de perks e passe a funcionar como uma simulação empresarial mais completa.

## Resultado

- Total atual de itens na loja: 145
- Novos itens adicionados nesta entrega: 67

## O que foi adicionado

- Itens genéricos para qualquer empresa.
- Itens específicos para:
  - Buquês da Vivi
  - Doce de Mel
  - Carros JDM
  - Baddie Beauty
- Itens complementares para empresas antigas.
- Novas categorias: Matéria-prima, Produtos, Ferramentas, Equipamentos, Mobiliário, Tecnologia, Software, Marketing, Atendimento, Logística, Embalagem, Decoração, Segurança, Equipe, Expansão, Estrutura e Experiência do Cliente.
- Novos campos nos itens:
  - `purchaseType`
  - `function`

## Tipos de compra

- `one_time`: compra única
- `recurring`: recorrente
- `consumable`: consumível
- `permanent_upgrade`: melhoria permanente

## Arquivos alterados

- `data/items.json`
- `src/shop.js`
- `src/company.js`
- `src/styles.css`


---

# Entrega 04 — Sistema de Valoração Empresarial

## Objetivo

Corrigir a desproporção em que empresas novas, ainda em fundação, apareciam mais valiosas que empresas antigas já em operação.

A partir desta entrega, o dashboard separa:

- Créditos empresariais: moeda do jogo.
- Caixa operacional: dinheiro simulado da empresa.
- Valor estimado: avaliação empresarial proporcional ao segmento.
- Patrimônio: caixa + ativos.
- Gastos acumulados.
- Lucro acumulado.
- Lucro semanal estimado.
- Nível de mercado.
- Potencial de crescimento.

## Regra principal

As empresas não competem apenas por tamanho financeiro bruto.

Uma empresa automotiva naturalmente possui caixa e ativos maiores, mas isso não significa que ela esteja jogando melhor. Por isso, o sistema usa escala empresarial, fase da empresa, risco e eficiência.

## Escalas implementadas

- artesanal
- micro_internacional
- pequeno_varejo
- varejo_moda
- servico_tecnico
- nicho_tecnologico
- automotivo_performance
- automotivo_premium

## Fase da empresa

Empresas em `Fundação` recebem redutor de valoração enquanto ainda não fizeram compras e não entraram em operação real.

Empresas em `Operação` são avaliadas integralmente.

## Arquivos alterados

- `data/companies.json`
- `src/shared.js`
- `src/app.js`
- `src/company.js`
- `company.html`
- `admin.html`
- `src/admin.js`
- `src/shop.js`
- `src/styles.css`

## Importante

Se o navegador estiver mostrando valores antigos, abra:

Painel do Professor → Resetar para JSON base

Isso recarrega o JSON atualizado e aplica a nova valoração.


---

# Entrega 05 — Sistema de acesso para GitHub Pages

## Senha administrativa

Senha padrão: `professor123`

Altere em `src/shared.js`, na constante `TEACHER_PASSWORD`.

## Modo aluno

Exemplos:

- `index.html?company=fixlab`
- `shop.html?company=fixlab`
- `company.html?company=fixlab`

No modo aluno, o aluno vê Resumo, Loja e Detalhes da própria empresa quando o parâmetro `company` é usado. A compra fica bloqueada.

## Modo professor

Clique em `Modo professor` e informe a senha para liberar Admin, Eventos, compras, exportação/importação e edição.

## Migração do JSON antigo

- FixLab: 0 item(ns) recuperado(s); créditos: 50
- LuxDrive: 0 item(ns) recuperado(s); créditos: 40
- Ateliê do Presente: 0 item(ns) recuperado(s); créditos: 165
- Império Gamer: 0 item(ns) recuperado(s); créditos: 260

Transações migradas/criadas: 4

Observação: o arquivo `JSON_ANTIGO.json` enviado parece conter apenas resumo de empresas caso não tenha `state.inventory/transactions`. Nesse caso, não é possível reconstruir a lista exata de compras, apenas preservar/conferir métricas e créditos.

## Publicação

Suba a pasta no GitHub Pages e use `acesso.html` para pegar os links dos alunos.
