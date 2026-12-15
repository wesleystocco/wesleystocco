const USER = process.env.GITHUB_USERNAME || 'wesleystocco';
const TOKEN = process.env.GITHUB_TOKEN || '';
const API = 'https://api.github.com';
const headers = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'wesleystocco-profile-readme',
  ...(TOKEN ? { Authorization: 'Bearer ' + TOKEN } : {}),
};

async function get(path) {
  const response = await fetch(API + path, { headers });
  if (!response.ok) throw new Error('GitHub API ' + response.status + ': ' + path);
  return response.json();
}
async function raw(repo, file) {
  const url = 'https://raw.githubusercontent.com/' + repo.full_name + '/' + repo.default_branch + '/' + file;
  const response = await fetch(url, { headers });
  return response.ok ? response.text() : null;
}
function replace(markdown, start, end, content) {
  const a = markdown.indexOf(start), b = markdown.indexOf(end);
  if (a < 0 || b < a) throw new Error('Marcador ausente: ' + start);
  return markdown.slice(0, a + start.length) + '\n' + content + '\n' + markdown.slice(b);
}
function skillIcons(ids, alt) {
  if (!ids.length) return '';
  return '<p align="center"><img src="https://skillicons.dev/icons?i=' + ids.join(',') + '&theme=dark&perline=8" alt="' + alt + '" /></p>';
}
function shield(label, color, logo) {
  return '<img src="https://img.shields.io/badge/' + encodeURIComponent(label) + '-' + color + '?style=flat-square&logo=' + encodeURIComponent(logo) + '&logoColor=white" alt="' + label + '" />';
}

const profile = await get('/users/' + USER);
const all = await get('/users/' + USER + '/repos?type=owner&sort=updated&per_page=100');
const repos = all.filter((r) => !r.fork && !r.archived && !r.private && r.full_name.toLowerCase() !== (USER + '/' + USER).toLowerCase())
  .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

const data = await Promise.all(repos.map(async (repo) => {
  const values = await Promise.all([
    get('/repos/' + repo.full_name + '/languages').catch(() => ({})),
    raw(repo, 'package.json'),
    raw(repo, 'composer.json'),
  ]);
  let pkg = {}, composer = {};
  try { pkg = values[1] ? JSON.parse(values[1]) : {}; } catch {}
  try { composer = values[2] ? JSON.parse(values[2]) : {}; } catch {}
  return {
    repo,
    languages: values[0],
    deps: { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) },
    composer: { ...(composer.require || {}), ...(composer['require-dev'] || {}) },
  };
}));

const langMap = {
  JavaScript: 'javascript', TypeScript: 'typescript', PHP: 'php', Python: 'python',
  HTML: 'html', CSS: 'css', Java: 'java', C: 'c', 'C++': 'cpp', 'C#': 'cs',
  Go: 'go', Rust: 'rust', Ruby: 'ruby', Swift: 'swift', Kotlin: 'kotlin', Dart: 'dart',
};
const languages = new Set(), frameworks = new Set(), extra = new Set();
const checks = [
  [['react', 'react-dom', '@vitejs/plugin-react'], 'react'],
  [['next'], 'nextjs'], [['astro'], 'astro'], [['laravel/framework'], 'laravel'],
  [['tailwindcss', '@tailwindcss/postcss'], 'tailwind'], [['vite'], 'vite'],
  [['three', '@react-three/fiber', '@react-three/drei'], 'threejs'],
  [['@supabase/supabase-js', '@supabase/ssr'], 'supabase'],
  [['@vercel/blob'], 'vercel'],
];
for (const item of data) {
  for (const name of Object.keys(item.languages)) if (langMap[name]) languages.add(langMap[name]);
  for (const pair of checks) if (pair[0].some((name) => item.deps[name])) frameworks.add(pair[1]);
  if (item.deps.typescript) languages.add('typescript');
  if (item.deps.openai) extra.add(shield('OpenAI API', '412991', 'openai'));
  if (item.deps.zustand) extra.add(shield('Zustand', '443E38', 'react'));
  if (item.deps['framer-motion']) extra.add(shield('Framer Motion', '0055FF', 'framer'));
  if (item.deps['lucide-react'] || item.deps['lucide-astro']) extra.add(shield('Lucide', 'F7DF1E', 'lucide'));
  if (item.deps['@react-three/fiber']) extra.add(shield('React Three Fiber', '20232A', 'threedotjs'));
  if (item.composer['laravel/framework']) frameworks.add('laravel');
  if (item.composer.php) languages.add('php');
}
if (data.some((x) => Object.keys(x.deps).length)) frameworks.add('nodejs');
frameworks.add('git');
frameworks.add('github');
if (data.some((x) => x.repo.homepage?.includes('vercel.app') || x.deps['@vercel/blob'])) frameworks.add('vercel');

const sections = [
  '<p align="center"><strong>Linguagens</strong></p>',
  skillIcons(['typescript', 'javascript', 'php', 'python', 'html', 'css', 'java', 'cpp', 'c', 'go', 'rust'].filter((x) => languages.has(x)), 'Linguagens'),
  '<p align="center"><strong>Frameworks e bibliotecas</strong></p>',
  skillIcons(['react', 'nextjs', 'astro', 'laravel', 'tailwind', 'vite', 'threejs'].filter((x) => frameworks.has(x)), 'Frameworks e bibliotecas'),
  '<p align="center"><strong>Plataforma e ferramentas</strong></p>',
  skillIcons(['supabase', 'vercel', 'nodejs', 'git', 'github'].filter((x) => frameworks.has(x)), 'Ferramentas'),
];
if (extra.size) sections.push('<p align="center">' + [...extra].join(' ') + '</p>');

const known = {
  fluencyos: 'Plataforma de aprendizado com mentores de IA, gamificação e trilhas interativas.',
  sekkolabia: 'Portal de descoberta de ferramentas de inteligência artificial e recursos digitais.',
  wesportifolio: 'Portfólio pessoal desenvolvido com Next.js, TypeScript e integração ao Supabase.',
  nutritrack: 'Aplicação web com React, TypeScript, Vite, Supabase e recursos 3D.',
  ritmoapp: 'Aplicativo de foco e estudos com IA, PWA e recursos personalizados.',
  nenboard: 'SaaS para gestão de projetos e acompanhamento de metas e OKRs.',
};
const top = data.slice(0, 8).map(({ repo }) => {
  const name = repo.name.toLowerCase();
  const description = repo.description || known[name] || 'Explore o repositório para conhecer a proposta e as tecnologias utilizadas.';
  const demo = repo.homepage || (name === 'fluencyos' ? 'https://fluencyos-curso-seven.vercel.app/' : name === 'sekkolabia' ? 'https://sekkolab-ia.vercel.app/' : '');
  return { name: repo.name, url: repo.html_url, demo, description, language: repo.language || 'Projeto', stars: repo.stargazers_count || 0, updated: new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(repo.updated_at)) };
});

const projectCells = top.map((p) =>
  '<td width="50%" valign="top" style="padding:14px;border:1px solid #30363d;border-radius:8px;background:#0d1117">' +
  '<strong><a href="' + p.url + '">' + p.name + '</a></strong><br/>' +
  '<sub>' + p.description + '</sub><br/>' +
  '<sub>' + p.language + ' &nbsp; · &nbsp; ★ ' + p.stars + ' &nbsp; · &nbsp; ' + p.updated + '</sub><br/>' +
  (p.demo ? '<a href="' + p.demo + '"><sub>Live demo ↗</sub></a>' : '') +
  '</td>'
);
const projectRows = [];
for (let index = 0; index < projectCells.length; index += 2) {
  projectRows.push('<tr>' + projectCells[index] + (projectCells[index + 1] || '<td width="50%"></td>') + '</tr>');
}
const projectCards = projectRows.join('\n');
const stars = data.reduce((sum, x) => sum + (x.repo.stargazers_count || 0), 0);
const langCount = new Set(data.flatMap((x) => Object.keys(x.languages))).size;
const stats = '<p align="center">' +
  '<img src="https://img.shields.io/badge/Repositories-' + data.length + '-38B2AC?style=for-the-badge&logo=github&logoColor=white" /> ' +
  '<img src="https://img.shields.io/badge/Stars-' + stars + '-A78BFA?style=for-the-badge&logo=github&logoColor=white" /> ' +
  '<img src="https://img.shields.io/badge/Followers-' + (profile.followers || 0) + '-60A5FA?style=for-the-badge&logo=github&logoColor=white" /> ' +
  '<img src="https://img.shields.io/badge/Languages-' + langCount + '-F0B66B?style=for-the-badge&logo=code&logoColor=white" />' +
  '</p>';

const fs = await import('node:fs/promises');
let markdown = await fs.readFile('readme.source.md', 'utf8');
markdown = replace(markdown, '<!-- AUTO-TECH-START -->', '<!-- AUTO-TECH-END -->', sections.filter(Boolean).join('\n'));
markdown = replace(markdown, '<!-- AUTO-PROJECTS-START -->', '<!-- AUTO-PROJECTS-END -->', '<table width="100%" cellpadding="8"><tbody>' + projectCards + '</tbody></table>');
markdown = replace(markdown, '<!-- AUTO-STATS-START -->', '<!-- AUTO-STATS-END -->', stats);
await fs.writeFile('readme.source.md', markdown);
console.log('Sincronizado: ' + top.length + ' projetos; ' + langCount + ' linguagens; ' + frameworks.size + ' ferramentas.');
