import { useState, type FormEvent } from 'react';
import { ApolloError } from '@apollo/client';
import { Button, Column, Content, Form, Grid, InlineNotification, PasswordInput, TextInput } from '@carbon/react';
import { Navigate, useLocation } from 'react-router-dom';
import { AppHeader } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { useAuth } from '../lib/auth-context';

function messageFor(error: unknown): string {
  if (error instanceof ApolloError) {
    const code = error.graphQLErrors[0]?.extensions?.code;
    if (code === 'RATE_LIMITED') return 'Too many sign-in attempts. Wait a few minutes and try again.';
    if (code === 'UNAUTHENTICATED' || code === 'BAD_USER_INPUT') return 'Your email or password is not correct.';
  }
  return 'We could not sign you in. Try again in a moment.';
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hintEmail = import.meta.env.DEV ? import.meta.env.VITE_SEED_HINT_EMAIL : undefined;
  const hintPassword = import.meta.env.DEV ? import.meta.env.VITE_SEED_HINT_PASSWORD : undefined;

  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? '/apply'} replace />;
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    setError(null);
    if (!email.trim() || !password) return;
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (e) {
      setError(messageFor(e));
      setSubmitting(false);
    }
  };

  return (
    <>
      <AppHeader />
      <Content id="main-content" className="r2r-content r2r-content--full">
        <Grid>
          <Column sm={4} md={6} lg={8}>
            <PageHeading title="Sign in" />
            <p className="r2r-muted">Sign in to open an account or pick up the application you started.</p>
            <Form className="r2r-login__form" onSubmit={onSubmit} noValidate aria-label="Sign in">
              {error && (
                <InlineNotification
                  kind="error"
                  role="alert"
                  lowContrast
                  hideCloseButton
                  title="Could not sign in"
                  subtitle={error}
                />
              )}
              <TextInput
                id="login-email"
                labelText="Email address"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                invalid={touched && !email.trim()}
                invalidText="Enter your email address."
              />
              <PasswordInput
                id="login-password"
                labelText="Password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                invalid={touched && !password}
                invalidText="Enter your password."
              />
              <div>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Signing in' : 'Sign in'}
                </Button>
              </div>
            </Form>
            {hintEmail && hintPassword && (
              <p className="r2r-login__hint r2r-muted" data-testid="seed-hint">
                Development sign-in: {hintEmail} / {hintPassword}
              </p>
            )}
          </Column>
        </Grid>
      </Content>
    </>
  );
}
