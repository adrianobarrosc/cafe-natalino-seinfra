# Café Natalino SEINFRA

Lista colaborativa do café da manhã natalino da Secretaria de Infraestrutura da Prefeitura do Recife.
**11/12 às 10h, no Gabinete da SEINFRA (9º Andar).**

A página (`index.html`) mostra os itens no centro e, ao lado, as vagas onde cada pessoa coloca o próprio nome.
Os nomes ficam numa Planilha Google e aparecem para todos em tempo real (a página se atualiza a cada 8 segundos).

## Como ligar a página à Planilha Google (uma vez só)

1. Crie uma Planilha Google nova, por exemplo "Café Natalino SEINFRA".
2. Na planilha, abra **Extensões → Apps Script**.
3. Apague o conteúdo de `Código.gs` e cole o conteúdo de [`apps-script/Code.gs`](apps-script/Code.gs). Salve.
4. No menu de funções, escolha **`configurar`** e clique em **Executar**. Autorize o acesso quando o Google pedir.
   Isso cria as abas **Itens** e **Inscrições**.
5. Clique em **Implantar → Nova implantação → Tipo: App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
6. Copie a URL gerada (termina em `/exec`) e cole em `index.html`, na linha `const API_URL = "";`.

Enquanto `API_URL` estiver vazia, a página funciona em **modo de demonstração**: os nomes ficam salvos só no navegador de quem preencheu.

## Como editar os itens

Os itens são lidos da aba **Itens** da planilha. Para incluir, retirar ou mudar quantas pessoas levam cada item, basta editar essa aba. Não é preciso mexer no código.

| id | grupo | icone | item | descricao | vagas | livre |
|----|-------|-------|------|-----------|-------|-------|
| item01 | Bolos | 🎂 | Bolo de chocolate | 1 unidade | 1 | |
| livre1 | Itens livres | ✨ | Item livre | Você escolhe o que levar | 1 | SIM |

- **id**: identificador curto, sem espaços. Não o altere depois que houver nomes inscritos.
- **vagas**: quantas pessoas podem levar aquele item.
- **livre**: `SIM` para itens em que a própria pessoa escreve o que vai levar.

## Regras de segurança da lista

- **Sem item escolhido além do ideal:** cada inscrição passa por um bloqueio no servidor. Se duas pessoas tentarem a última vaga ao mesmo tempo, só a primeira é registrada e a outra recebe um aviso.
- **Remoção:** só quem colocou o nome, no mesmo celular ou computador, pode removê-lo pela página. O organizador pode apagar qualquer linha direto na aba **Inscrições**.
