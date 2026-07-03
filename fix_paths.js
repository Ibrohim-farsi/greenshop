const fs = require('fs');
let content = fs.readFileSync('c:/Users/user/Desktop/GREENSHOP/js/main.js', 'utf8');

const pathLogic = `
const inPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('pages\\\\');
const basePath = inPages ? '' : 'pages/';
const rootPath = inPages ? '../' : '';
`;

content = content.replace(/^\"use strict\";\s*/, '\"use strict\";\n' + pathLogic);

content = content.replace(/href='product\.html/g, "href='${basePath}product.html");
content = content.replace(/<img src=\"\$\{product\.thumbnail\}/g, "<img src=\"${rootPath}${product.thumbnail}");
content = content.replace(/href=\"product\.html/g, "href=\"${basePath}product.html");
content = content.replace(/<img src=\"\$\{item\.product\.thumbnail\}/g, "<img src=\"${rootPath}${item.product.thumbnail}");
content = content.replace(/href=\"index\.html/g, "href=\"${rootPath}index.html");
content = content.replace(/href=\"\.\.\/index\.html/g, "href=\"${rootPath}index.html");

fs.writeFileSync('c:/Users/user/Desktop/GREENSHOP/js/main.js', content);
console.log('Fixed paths in js/main.js');
