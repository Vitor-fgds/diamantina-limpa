import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Sem "globals" no Vitest, o Testing Library não desmonta sozinho entre os testes.
afterEach(cleanup);

// O jsdom não implementa a rolagem (o ScrollRestoration do router chama scrollTo).
window.scrollTo = () => {};
