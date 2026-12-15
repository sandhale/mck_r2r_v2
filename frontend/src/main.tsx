import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ApolloProvider } from '@apollo/client';
import { Theme } from '@carbon/react';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { apolloClient } from './lib/apollo-client';
import { AuthProvider } from './lib/auth-context';
import './styles/index.scss';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <Theme theme="white">
      <ApolloProvider client={apolloClient}>
        <AuthProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </AuthProvider>
      </ApolloProvider>
    </Theme>
  </StrictMode>,
);
