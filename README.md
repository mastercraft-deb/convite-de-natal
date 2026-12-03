# Convite de Natal online

Site estático (HTML + CSS + JavaScript) que roda no GitHub Pages e guarda as confirmações no Supabase.

**Fluxo:** presente fechado → toque abre o presente (e começa a música) → carta do Manuel Reis → botão "Confirmar presença" já abre o cadastro sobre a árvore → tela "Presença confirmada!" → árvore com a nova bolinha, sem o botão de confirmar.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | Estrutura das telas |
| `style.css` | Visual, animações e fade-in |
| `app.js` | Árvore, neve, galhos, música, cadastro, área do administrador e integração com o Supabase |
| `config.js` | **Você edita:** chaves do Supabase, dados do evento, nome do arquivo de música |
| `supabase-setup.sql` | Cria a tabela, as regras de segurança e o bucket de fotos |
| `musica.mp3` | **Você adiciona:** a música de fundo (não vem no projeto) |
| `logo.png` | Logo do grupo, mostrada no canto superior direito da carta (PNG transparente com texto branco, por isso vai numa plaquinha escura) |

## Passo a passo

1. **Supabase:** crie um projeto em supabase.com. Em *SQL Editor*, cole o conteúdo de `supabase-setup.sql` e clique em *Run*. Se você já tinha rodado a versão anterior, rode de novo: o arquivo atualiza o banco sem apagar dados.
2. **Chaves:** em *Project Settings → API*, copie a *Project URL* e a chave pública (`anon` / `publishable`) para o `config.js`. Nunca use a chave `service_role`.
3. **Evento:** ajuste data, local e mensagem no `config.js`.
4. **Música:** coloque um arquivo `musica.mp3` na mesma pasta do `index.html`. Use uma música livre de direitos ou que você tenha licença para usar. Sem o arquivo, o site funciona normalmente, só sem som.
5. **Administrador:** siga a seção abaixo.
6. **Testar:** abra o `index.html` no navegador. Com o `config.js` vazio, ele roda em modo demonstração (começa sem convidados; os dados ficam só no seu navegador).
7. **Publicar:** suba tudo para um repositório no GitHub e ative *Settings → Pages → Deploy from a branch → main / (root)*.

## Área do administrador

Na **tela do presente**, aperte a tecla **R**. Aparece o login do administrador; depois de entrar, você vê uma tabela com a foto (quando houver) e o nome de todos que confirmaram presença.

Como criar o seu acesso (uma vez só):

1. No Supabase, vá em *Authentication → Users → Add user* e cadastre o seu **e-mail e senha** (marque "Auto Confirm User"). A senha fica criptografada no Supabase, nunca na tabela de convidados.
2. Ainda em *Authentication*, desligue o cadastro público de novos usuários (*Allow new users to sign up*).
3. Em *Table Editor → convidados → Insert row*, crie a sua linha com o **mesmo e-mail**, `confirmado = false` e **`adm = true`** (true equivale a 1; convidados ficam com false, que equivale a 0).
4. No site, o "usuário" do login é esse e-mail.

Seu cadastro de administrador não aparece na árvore nem na lista de confirmados.

## Como os dados ficam protegidos

- Quem visita o site só consegue **inserir** uma confirmação, e nunca como administrador. Ninguém lê telefone ou e-mail pelo site.
- A árvore lê uma visão pública que expõe apenas nome, foto e data da confirmação.
- A tabela completa só pode ser lida por quem está logado como administrador. Telefone e e-mail também ficam no *Table Editor* do painel do Supabase.
- Cada e-mail só pode confirmar uma vez.

## Limites e dicas

- A foto de perfil é opcional: quem não envia foto aparece na árvore com uma bola colorida com as iniciais.
- A árvore comporta bem até uns 40 convidados; acima disso as bolinhas encolhem e podem se sobrepor um pouco.
- O botão de confirmar some pelo navegador (localStorage). Se a pessoa abrir em outro aparelho, ele reaparece, mas o e-mail duplicado é recusado.
- A tecla R só existe em computador. No celular não há como abrir a área do administrador.
- O botão redondo de som (canto inferior direito, nas telas da carta e da árvore) liga e desliga a música. Ele só aparece se o `musica.mp3` carregar.
- Na tela da árvore, o botão "Voltar para a carta" no topo reabre a carta.
- Para trocar a logo, substitua o `logo.png` mantendo o nome. Se a nova logo for escura, troque a cor da plaquinha (`.carta-logo` no `style.css`).
- Se começar a receber confirmações falsas, o próximo passo é adicionar um captcha (Cloudflare Turnstile, por exemplo).
