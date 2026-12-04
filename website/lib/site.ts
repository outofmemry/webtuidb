// Engine logos are Simple Icons (CC0) in public/logos, drawn as masks so they take any colour. color: the logo in
// the hero strip; body: the engine's capsule in the engines panel.
export const ENGINES = [
  { name: 'PostgreSQL', slug: 'postgresql', body: '#5f87ea', color: '#6d8fe8', kind: 'relational' },
  { name: 'MySQL', slug: 'mysql', body: '#3fa3b6', color: '#5d97c9', kind: 'relational' },
  { name: 'MariaDB', slug: 'mariadb', body: '#c7775a', color: '#c98a5f', kind: 'relational' },
  { name: 'ClickHouse', slug: 'clickhouse', body: '#cfa63d', color: '#f5d63d', kind: 'columnar' },
  { name: 'Cassandra', slug: 'apachecassandra', body: '#7d8ef0', color: '#4fb3d9', kind: 'wide column' },
  { name: 'DynamoDB', slug: 'amazondynamodb', body: '#9a7cec', color: '#7d8cf0', kind: 'key-value' },
  { name: 'Redis', slug: 'redis', body: '#e0605c', color: '#ff5a4e', kind: 'key-value' },
  { name: 'MongoDB', slug: 'mongodb', body: '#58a957', color: '#5fbf5a', kind: 'document' },
] as const

export const GH = 'https://github.com/outofmemry/webtuidb'
export const DOCS = 'https://outofmemry.github.io/webtuidb/'
export const BREW = 'brew install --HEAD outofmemry/tap/webtuidb'
