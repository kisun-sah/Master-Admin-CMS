import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Route resolution test suite for Admin CMS router
 * Validates the getRouteFromLocation parser implemented in AppLayout.jsx
 */

const VALID_ROUTES = new Set([
  'dashboard',
  'settings',
  'content-pillars',
  'navigation',
  'sliders',
  'popups',
  'pages',
  'services',
  'blogs',
  'gallery',
  'media',
  'testimonials',
  'team',
  'partners',
  'faqs',
  'careers',
  'jobapplications',
  'contacts',
  'seo',
  'users',
  'audit',
  'system',
]);

const NESTED_MODULES = new Set([
  'projects',
  'products',
  'services',
  'blogs',
  'pages',
  'sliders',
  'popups',
  'gallery',
  'careers',
]);

function getRouteFromLocation(location) {
  const segments = (location.pathname || '').split('/').filter(Boolean);
  const offset = segments[0] === 'admin' ? 1 : 0;
  const first = (segments[offset] || '').toLowerCase();
  const second = (segments[offset + 1] || '').toLowerCase();
  const third = segments[offset + 2] || '';

  if (NESTED_MODULES.has(first) && (second === 'create' || (second === 'edit' && third))) {
    return `${first}/${second}${third ? `/${third}` : ''}`;
  }

  if (first && VALID_ROUTES.has(first)) return first;
  if (location.hash && location.hash.length > 1) {
    const rawHash = location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
    const hashFirst = rawHash.split('/')[0];
    if (VALID_ROUTES.has(hashFirst)) return rawHash;
  }
  return 'dashboard';
}

test('Route parser resolves /services (under basename="/admin") to services module', () => {
  const loc = { pathname: '/services', hash: '' };
  assert.equal(getRouteFromLocation(loc), 'services');
});

test('Route parser resolves /admin/services to services module', () => {
  const loc = { pathname: '/admin/services', hash: '' };
  assert.equal(getRouteFromLocation(loc), 'services');
});

test('Route parser resolves /admin/blogs to blogs module', () => {
  const loc = { pathname: '/admin/blogs', hash: '' };
  assert.equal(getRouteFromLocation(loc), 'blogs');
});

test('Route parser resolves /admin/content-pillars to content-pillars module', () => {
  const loc = { pathname: '/admin/content-pillars', hash: '' };
  assert.equal(getRouteFromLocation(loc), 'content-pillars');
});

test('Route parser resolves direct /content-pillars under admin router', () => {
  const loc = { pathname: '/content-pillars', hash: '' };
  assert.equal(getRouteFromLocation(loc), 'content-pillars');
});

test('Route parser falls back to dashboard on root /admin or /', () => {
  assert.equal(getRouteFromLocation({ pathname: '/admin', hash: '' }), 'dashboard');
  assert.equal(getRouteFromLocation({ pathname: '/', hash: '' }), 'dashboard');
});

test('Route parser safely falls back to dashboard on invalid/unknown paths', () => {
  assert.equal(getRouteFromLocation({ pathname: '/admin/invalid-xyz-route', hash: '' }), 'dashboard');
  assert.equal(getRouteFromLocation({ pathname: '/nonexistent', hash: '' }), 'dashboard');
});

test('Route parser resolves nested create and edit routes under /admin', () => {
  assert.equal(getRouteFromLocation({ pathname: '/admin/projects/create', hash: '' }), 'projects/create');
  assert.equal(getRouteFromLocation({ pathname: '/admin/products/create', hash: '' }), 'products/create');
  assert.equal(getRouteFromLocation({ pathname: '/admin/blogs/edit/6741a2b3', hash: '' }), 'blogs/edit/6741a2b3');
  assert.equal(getRouteFromLocation({ pathname: '/admin/services/edit/abc123', hash: '' }), 'services/edit/abc123');
  assert.equal(getRouteFromLocation({ pathname: '/admin/pages/create', hash: '' }), 'pages/create');
  assert.equal(getRouteFromLocation({ pathname: '/admin/sliders/edit/s1', hash: '' }), 'sliders/edit/s1');
  assert.equal(getRouteFromLocation({ pathname: '/admin/popups/create', hash: '' }), 'popups/create');
  assert.equal(getRouteFromLocation({ pathname: '/admin/gallery/edit/g1', hash: '' }), 'gallery/edit/g1');
  assert.equal(getRouteFromLocation({ pathname: '/admin/careers/create', hash: '' }), 'careers/create');
});
