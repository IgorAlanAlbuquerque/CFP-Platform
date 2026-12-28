# Quickstart: validar a submissão de palestras

Executar na raiz do workspace, após a implementação.

## Pré-requisitos

- Node 24.15 ou superior
- `npm ci`
- `npx playwright install` (o projeto testa em Chromium, Firefox e WebKit)

## Testes automatizados

```powershell
npx nx run-many -t lint
npx nx run-many -t test
npx nx run-many -t build
```

No Windows, abra a pasta com a letra do drive em maiúscula (`D:\`, não `d:\`): com ela em minúscula, `frontend:test` falha (ver [research.md](research.md), item 10).

Os e2e gravam propostas. Use um banco separado e deixe livres as portas 3000 e 4200, sem servidores de desenvolvimento abertos:

```powershell
$env:CFP_DATABASE_PATH = "tmp/e2e.sqlite"
npx nx e2e api-e2e
npx nx e2e frontend-e2e
Remove-Item Env:CFP_DATABASE_PATH
```

Os dois comandos usam as mesmas portas; execute um de cada vez.

## Validação manual

Inicie com `npx nx serve frontend`, que também sobe a API, e abra `http://localhost:4200`.

1. **Estado inicial**: campos vazios, GDE desmarcado, nenhum erro e botão bloqueado.
2. **Erro**: digite `ana@` no e-mail e saia do campo. A mensagem aparece e some após a correção.
3. **Sucesso**: envie dados válidos. A confirmação mostra o identificador.
4. **Durabilidade**: reinicie o servidor e consulte o identificador:

   ```powershell
   node -e "const {DatabaseSync}=require('node:sqlite'); console.log(new DatabaseSync('data/cfp.sqlite',{readOnly:true}).prepare('SELECT * FROM submissions WHERE id = ?').get(process.argv[1]))" "<id>"
   ```

5. **Falha**: com a página aberta, bloqueie `/api/submissions` nas ferramentas do navegador e envie. O erro aparece e os dados permanecem. Desbloqueie e tente de novo.
6. **Recusa pela API**: deve imprimir `400` e apontar `isGDE` e `id`:

   ```powershell
   node -e "fetch('http://localhost:3000/api/submissions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:'x',name:'Ana',email:'ana@example.com',talkTitle:'Signals',isGDE:'true'})}).then(async r=>console.log(r.status,await r.text()))"
   ```

7. **Acessibilidade**: repita os passos 2 e 3 só com teclado e depois com leitor de tela, conferindo os anúncios descritos em [contracts/submission-page.md](contracts/submission-page.md). Verifique também em 320 px de largura.
