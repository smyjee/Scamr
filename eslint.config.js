import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

// Scamr's core guarantees are enforced here:
//  1. No HTML sinks: the pasted message is untrusted and is rendered with
//     textContent and createElement only.
//  2. Never fetch, open, preview or follow anything in the message (links,
//     phone numbers, images), and no analytics, beacons or cookies. Network
//     APIs are banned everywhere except the two allowlisted call sites (the
//     optional AI explanation POST to our own /api/explain, and the server-side
//     Turnstile verification), each of which carries a scoped eslint-disable comment.
const htmlSinks = [
  { property: 'innerHTML', message: 'Render untrusted text with textContent.' },
  { property: 'outerHTML', message: 'Render untrusted text with textContent.' },
  { property: 'insertAdjacentHTML', message: 'Render untrusted text with textContent.' },
  { property: 'srcdoc', message: 'srcdoc is an HTML sink.' },
  { property: 'createContextualFragment', message: 'HTML parsing sink.' },
  { object: 'document', property: 'write', message: 'document.write is not allowed.' },
  { object: 'document', property: 'writeln', message: 'document.writeln is not allowed.' },
  { object: 'document', property: 'cookie', message: 'Scamr uses no cookies.' },
  { object: 'window', property: 'open', message: 'Scamr never opens anything from the message.' },
  { object: 'location', property: 'assign', message: 'Scamr never navigates to anything from the message.' },
  { object: 'location', property: 'replace', message: 'Scamr never navigates to anything from the message.' },
  { object: 'navigator', property: 'sendBeacon', message: 'No beacons, analytics or tracking.' },
  { object: 'globalThis', property: 'fetch', message: 'Scamr never fetches anything from the message.' },
  { object: 'window', property: 'fetch', message: 'Scamr never fetches anything from the message.' },
];

const networkGlobals = [
  { name: 'fetch', message: 'Scamr never fetches anything from the message (see docs/THREAT_MODEL.md).' },
  { name: 'XMLHttpRequest', message: 'No network requests from analysis or UI code.' },
  { name: 'WebSocket', message: 'No network requests from analysis or UI code.' },
  { name: 'EventSource', message: 'No network requests from analysis or UI code.' },
  { name: 'DOMParser', message: 'HTML parsing sink.' },
  { name: 'open', message: 'Scamr never opens anything from the message.' },
];

export default tseslint.config(
  { ignores: ['dist/', 'node_modules/', '.wrangler/', 'test-results/', 'playwright-report/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      'no-restricted-properties': ['error', ...htmlSinks],
      'no-restricted-globals': ['error', ...networkGlobals],
      'no-restricted-syntax': [
        'error',
        { selector: "AssignmentExpression[left.object.name='location']", message: 'Scamr never navigates to anything from the message.' },
        { selector: "AssignmentExpression[left.property.name='href'][left.object.name='location']", message: 'Scamr never navigates.' },
        { selector: "CallExpression[callee.property.name='setAttribute'][arguments.0.value='href']", message: 'Never render anything from the message as a link.' },
        { selector: "CallExpression[callee.property.name='setAttribute'][arguments.0.value='src']", message: 'Never load anything from the message.' },
        { selector: "NewExpression[callee.name='Image']", message: 'No image beacons.' },
        { selector: "CallExpression[callee.name='eval']", message: 'No eval.' },
        { selector: "NewExpression[callee.name='Function']", message: 'No Function constructor.' },
      ],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // The share-target service worker is plain browser JS served from public/.
    files: ['public/**/*.js'],
    languageOptions: { globals: { ...globals.serviceworker, ...globals.browser } },
  },
  {
    // Tests and build scripts run in Node and may use network-free helpers freely.
    files: ['tests/**', 'scripts/**', '*.config.*'],
    rules: { 'no-restricted-globals': 'off', 'no-restricted-properties': 'off', 'no-restricted-syntax': 'off' },
  },
);
