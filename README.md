# LPRead – Teu livro. Teu jeito

Leitor de PDF que transforma o livro em texto corrido, com fonte, tema, páginas, busca, favoritos e imagens recortadas.

## Estrutura
```
index.html            página principal
manifest.webmanifest  nome, cores e ícones (instalação como app)
sw.js                 funcionamento offline
css/app.css           estilos e temas
icons/                ícones do app
js/core/              estado e configurações
js/storage/           banco local (IndexedDB)
js/library/           biblioteca
js/importer/          PDF → blocos (texto e imagens)
js/reader/            leitor, painéis, anotações, navegação, zoom de imagem
js/cloud/             backup na nuvem (esboço)
js/main.js            inicialização
firebase/             regras e exemplo de configuração
```
Os scripts são carregados em ordem pelo `index.html` e compartilham o mesmo escopo.

## Publicar pelo celular
O app precisa estar em HTTPS para instalar. Opções sem computador:
1. **Netlify Drop** (app.netlify.com/drop): envie a pasta ou o .zip e abra o endereço gerado.
2. **GitHub Pages**: crie um repositório, envie os arquivos (em github.dev dá para criar pastas) e ative Pages em Settings.

Depois, no Chrome: menu → **Instalar app**. Abra uma vez com internet para o modo offline funcionar.
Ao mudar qualquer arquivo, aumente `V` em `sw.js`.

## Firebase (backup)
1. Crie o projeto, ative **Authentication (Google)**, **Firestore** e **Storage**.
2. Cole as regras de `firebase/*.rules`.
3. Copie `firebase-config.example.js` para `firebase-config.js` e preencha.
4. Implemente `js/cloud/cloud.js`: progresso e favoritos no Firestore (`users/{uid}/books/{id}`), conteúdo do livro no Storage.
