# Painel de Inteligência de Desmontes — GitHub Actions

Este projeto usa:
- GitHub Pages para publicar a interface HTML;
- GitHub Actions para executar Python na nuvem do GitHub;
- Databricks SQL Connector para consultar a tabela;
- JSON como arquivo intermediário entre a rotina Python e o HTML.

**Importante:** o GitHub Pages publica o site na internet. O arquivo `dados/dados.json` também ficará público quando publicado. Só conecte dados reais depois de obter aprovação institucional para essa publicação.

## 1. O que o fluxo faz

1. O workflow é iniciado manualmente ou a cada 15 minutos.
2. Um runner temporário do GitHub instala Python e as bibliotecas necessárias.
3. O script consulta `detran-sandbox`.`detran-x`.`place_id_desmontes_sem_tratamento`.
4. O resultado é gravado em `frontend/dados.json`.
5. O GitHub Pages publica o HTML e o JSON.
6. O navegador lê o JSON publicado.

Não é necessário instalar Python no computador de trabalho. O Python é instalado apenas no runner temporário do GitHub Actions.

## 2. Antes de conectar dados reais

Peça à equipe responsável pelo Databricks/TI:
- autorização para um serviço externo (GitHub Actions) acessar o workspace;
- uma identidade de serviço Databricks (Service Principal) para automação;
- um segredo OAuth M2M para essa identidade;
- permissão `CAN USE` no SQL Warehouse;
- permissão `SELECT` somente na tabela necessária;
- confirmação de que o workspace aceita conexões de runners hospedados pelo GitHub.

O projeto usa OAuth M2M. Não use uma conexão sem autenticação. Não use seu token pessoal permanente em automação.

## 3. Configurar GitHub Secrets

No repositório: **Settings → Secrets and variables → Actions → New repository secret**.

Cadastre:
- `DATABRICKS_SERVER_HOSTNAME`: Server Hostname sem `https://`;
- `DATABRICKS_HTTP_PATH`: HTTP Path do SQL Warehouse;
- `DATABRICKS_CLIENT_ID`: ID/UUID do Service Principal;
- `DATABRICKS_CLIENT_SECRET`: segredo OAuth M2M do Service Principal.

Não coloque esses valores nos arquivos, no HTML, no JavaScript ou em mensagens de commit. Não imprima variáveis de ambiente nos logs.

## 4. Publicação no GitHub Pages

1. Envie o conteúdo deste projeto para um repositório GitHub.
2. Abra **Settings → Pages**.
3. Em **Build and deployment → Source**, selecione **GitHub Actions**.
4. Confira se o workflow `.github/workflows/atualizar-e-publicar.yml` está na branch padrão.
5. Abra a aba **Actions**, selecione o workflow e clique em **Run workflow**.
6. Depois de uma execução bem-sucedida, o endereço do Pages aparecerá em **Settings → Pages**.

O primeiro teste pode ser feito manualmente. O agendamento está configurado para 15 em 15 minutos.

## 5. Atenção à visibilidade

GitHub Pages é um site público na internet, inclusive quando a origem do site está em repositório privado. Portanto, qualquer pessoa que conheça o endereço poderá abrir o painel e baixar o JSON publicado.

O hostname e o HTTP Path são guardados como Secrets e não são enviados ao navegador. Mesmo assim, não publique dados reais sem autorização da área responsável. O repositório privado protege o código-fonte, mas não torna o site Pages privado.

## 6. FastAPI

FastAPI não é necessário nesta arquitetura. É uma biblioteca/framework Python para criar APIs HTTP. Poderia ser instalada no runner do GitHub Actions, mas o runner termina ao final da tarefa e não fica disponível para atender o navegador continuamente. Para este teste agendado, o script Python gera um JSON estático; no futuro, FastAPI pode ser hospedado em Databricks Apps ou Azure.

## 7. Limitações e custos

- O GitHub Actions executa tarefas temporárias; não é um servidor permanente.
- Agendamentos podem atrasar em períodos de alta demanda.
- O SQL Warehouse pode gerar custos de computação a cada consulta.
- O uso do GitHub Actions está sujeito aos limites e à política do plano/organização.
- Se o workspace Databricks restringir acesso de rede, o runner hospedado pelo GitHub poderá não conseguir conectar. Nesse caso, TI precisará avaliar rede permitida, runner próprio ou outra hospedagem institucional.

## 8. Estrutura

```text
.github/workflows/atualizar-e-publicar.yml
scripts/consultar_databricks.py
frontend/index.html
frontend/style.css
frontend/app.js
frontend/dados.json
```
