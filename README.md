# Lista Mestra de Documentos e Registros (SGQ · ISO 9001:2015)

Lista mestra de documentos e controle de registros do SGQ, com departamentos, responsáveis, aprovação digital,
impressão, exportação CSV/JSON e perfis Administrador, Master e Usuário.

Endereço: **https://eguilherme88-wq.github.io/listamestra/**

## Dados na nuvem (Firebase)

Quando aberto pelo endereço publicado, o sistema guarda tudo no Firestore do projeto da empresa e funciona em
qualquer aparelho, com os dados sincronizados em tempo real:

- **Primeiro acesso**: o sistema pede para criar o **Administrador** (usuário, nome e senha). Se o navegador já tiver
  dados salvos da versão local, eles podem ser enviados para o servidor nesse momento.
- **Usuários**: o Administrador cadastra os demais em *Usuários e Acessos*. Cada um entra com o próprio usuário e senha
  (Firebase Authentication). Usuário excluído ou inativo perde o acesso na hora.
- **Aprovação digital**: a senha da assinatura é conferida pelo servidor.
- Regras de segurança: `firestore.rules` (publicadas no console do Firebase de cada projeto).
- O arquivo `.html` baixado e aberto no computador continua funcionando no **modo local** (dados só naquele navegador).
  No endereço publicado, `?local` força o modo local.

## Empresas (um projeto Firebase por empresa)

| Endereço | Empresa | Projeto Firebase |
|---|---|---|
| `/listamestra/` | Partner | `partner-listamestra` (conta emoraesguilherme78@gmail.com) |
| `/listamestra/essencis/` | Catarinense Engenharia Ambiental (Essencis) | `partner-listamestra-essencis` (conta essencisjoinville@gmail.com) |

A pasta de cada empresa tem só um `index.html` que carrega o app principal e um `manifest.webmanifest` próprio
(app instalável separado). A configuração do Firebase de cada empresa fica em `EMPRESAS`, no início do `index.html`.
Os dados guardados no aparelho (preferências e cópia local) também ficam separados por empresa.

Para uma nova empresa: criar o projeto (Firestore + Authentication por e-mail/senha + domínio autorizado
`eguilherme88-wq.github.io`), publicar `firestore.rules`, adicionar a entrada em `EMPRESAS` e copiar a pasta
`essencis/` com o novo nome (ajustando nome e endereços do manifesto).

## Instalar como app

Abra o endereço da empresa no Chrome ou no Edge e clique em **Instalar app** (no iPhone/iPad: Safari › Compartilhar ›
Adicionar à Tela de Início). Cada empresa instala como um app separado.

---

© Partner Sistemas Modulares. Todos os direitos reservados.
