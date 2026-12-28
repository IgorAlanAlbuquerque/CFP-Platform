# Quickstart: validar o dashboard de palestras

Executar na raiz do workspace, após a implementação. Pré-requisitos e cuidados com portas e com a letra do drive no Windows: [quickstart da 001](../001-add-cfp-feature/quickstart.md).

## Testes automatizados

```powershell
npx nx run-many -t lint test build
$env:CFP_DATABASE_PATH = "tmp/e2e.sqlite"
npx nx e2e api-e2e
npx nx e2e frontend-e2e
Remove-Item Env:CFP_DATABASE_PATH
```

Todos devem passar. Execute os dois e2e em sequência, sem servidores de desenvolvimento abertos.

## Validação manual

Use um banco separado, para não misturar dados de teste:

```powershell
$env:CFP_DATABASE_PATH = "tmp/dashboard.sqlite"
npx nx serve frontend
```

1. **Vazio**: com o banco novo, abra `http://localhost:4200/dashboard`. Aparece "Ainda não há palestras submetidas."
2. **Jornada**: use "Submeter palestra", envie uma proposta e, na confirmação, use "Ver palestras submetidas". A proposta aparece com o total "1 palestra submetida".
3. **Ordem**: envie outra. Ela aparece em primeiro lugar.
4. **Sem e-mail**: deve imprimir `200` e itens apenas com `id`, `name`, `talkTitle` e `isGDE`:

   ```powershell
   node -e "fetch('http://localhost:3000/api/submissions').then(async r=>console.log(r.status,await r.text()))"
   ```

5. **Falha**: bloqueie `/api/submissions` nas ferramentas do navegador e recarregue. Aparece o erro, não a mensagem de lista vazia. Desbloqueie e use "Tentar novamente": a lista aparece.
6. **Volume (SC-002)**: em outro terminal, com o servidor ativo, registre 500 propostas e recarregue. A lista aparece em até 2 segundos:

   ```powershell
   node -e "(async()=>{for(let i=1;i<=500;i++){const r=await fetch('http://localhost:3000/api/submissions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Pessoa '+i,email:'p'+i+'@example.com',talkTitle:'Palestra '+i,isGDE:i%2===0})});if(r.status!==201)throw new Error(r.status)}console.log('ok')})()"
   ```

7. **Visual (SC-006)**: compare as duas páginas lado a lado: títulos, cards, botões, espaçamentos e foco.
8. **Acessibilidade**: repita os passos 2 e 5 só com teclado e depois com leitor de tela, conferindo os anúncios de [contracts/dashboard-page.md](contracts/dashboard-page.md). Verifique também em 320 px de largura.

Ao terminar, encerre o servidor e execute `Remove-Item Env:CFP_DATABASE_PATH`.
