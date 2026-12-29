# Chá de bebê da Maria Eliza

- **Convite:** https://rconvoficial.github.io/mariaeliza/
- **Painel de confirmações:** https://rconvoficial.github.io/mariaeliza/painel.html

## Colocar no ar

No GitHub: **Settings → Pages → Deploy from a branch → main / (root) → Save**.

## Ligar as confirmações

1. Crie uma planilha nova no Google Planilhas.
2. Nela, abra **Extensões → Apps Script**, apague o que estiver lá e cole o conteúdo de `apps-script/Codigo.gs`.
3. Escolha a senha do painel na linha `const SENHA = "";` e salve. A senha fica só no Apps Script, nunca aqui no GitHub.
4. **Implantar → Nova implantação → App da Web**. Em "Executar como", **Eu**. Em "Quem pode acessar", **Qualquer pessoa**. Autorize e copie o link que termina em `/exec`.
5. Cole o link em `config.js`, no `SCRIPT_URL`.

Se mudar o código ou a senha depois: **Implantar → Gerenciar implantações → editar → Nova versão**. O link continua o mesmo.
