// Cria as marcas da loja e as categorias até existir o cadastro delas no painel, e as cores base do catálogo.
// Pode rodar de novo: o que já existe, pelo nome ou pelo slug, fica como está.
// Uso: pnpm db:seed (lê o DATABASE_URL do api/.env)
import { Pool } from '@neondatabase/serverless';

const BRANDS = ['Grizzly', 'Lost', 'RVCA', 'Vans'];

const CATEGORIES = [
  { name: 'Tênis', grid: 'num' },
  { name: 'Camisetas', grid: 'apparel' },
  { name: 'Moletons', grid: 'apparel' },
  { name: 'Calças', grid: 'num' },
  { name: 'Bonés', grid: 'one' },
  { name: 'Óculos', grid: 'one' },
  { name: 'Shapes & Skate', grid: 'one' },
];

// As cores mais comuns em tênis e camisetas, para o "+ Nova cor" do cadastro ser exceção. Só cores base: "Preto/Branco"
// é a combinação de duas no produto. As cinco primeiras já vêm da migration 0004. Tom em #rrggbb minúsculo (check do banco).
const COLORS = [
  { name: 'Preto', hex: '#111014' },
  { name: 'Branco', hex: '#ffffff' },
  { name: 'Off-white', hex: '#f3f0ea' },
  { name: 'Cinza mescla', hex: '#c6c1d1' },
  { name: 'Verde', hex: '#0f6b37' },
  { name: 'Cinza', hex: '#8a8d91' },
  { name: 'Grafite', hex: '#3d3f43' },
  { name: 'Prata', hex: '#c0c4c8' },
  { name: 'Bege', hex: '#d8c7a8' },
  { name: 'Caramelo', hex: '#a8672e' },
  { name: 'Marrom', hex: '#5b3a29' },
  { name: 'Marinho', hex: '#1c2541' },
  { name: 'Azul', hex: '#2f5fb3' },
  { name: 'Azul claro', hex: '#9cc3e6' },
  { name: 'Verde militar', hex: '#4b5320' },
  { name: 'Verde água', hex: '#7fcbc4' },
  { name: 'Vermelho', hex: '#c62828' },
  { name: 'Vinho', hex: '#5c1a2b' },
  { name: 'Rosa', hex: '#f1a7c0' },
  { name: 'Lilás', hex: '#b9a3d6' },
  { name: 'Roxo', hex: '#6a3d9a' },
  { name: 'Laranja', hex: '#e8702a' },
  { name: 'Amarelo', hex: '#f2c230' },
  { name: 'Mostarda', hex: '#c8962c' },
  { name: 'Dourado', hex: '#c9a24a' },
];

// Mesmo resultado do slugify da API: sem acento, minúsculas, hífen entre palavras.
const slugify = (value) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL não definido: crie o api/.env a partir do .env.example.');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

console.log(`Banco: ${new URL(process.env.DATABASE_URL).host}`);

try {
  for (const name of BRANDS) {
    const { rowCount } = await pool.query(
      'insert into brands (name, slug) values ($1, $2) on conflict do nothing',
      [name, slugify(name)],
    );
    console.log(`marca     ${rowCount ? 'criada   ' : 'já existe'} ${name}`);
  }

  for (const { name, grid } of CATEGORIES) {
    const { rowCount } = await pool.query(
      'insert into categories (name, slug, grid) values ($1, $2, $3) on conflict do nothing',
      [name, slugify(name), grid],
    );
    console.log(`categoria ${rowCount ? 'criada   ' : 'já existe'} ${name}`);
  }

  // O nome é único sem diferenciar maiúscula (colors_name_unique): "preto" não duplica o "Preto".
  for (const { name, hex } of COLORS) {
    const { rowCount } = await pool.query('insert into colors (name, hex) values ($1, $2) on conflict do nothing', [name, hex]);
    console.log(`cor       ${rowCount ? 'criada   ' : 'já existe'} ${name}`);
  }
} finally {
  await pool.end();
}
