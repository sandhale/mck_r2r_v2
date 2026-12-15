import type { Page } from '@playwright/test';

interface GraphQLResponse<T> {
  data?: T;
  errors?: { message: string; extensions?: { code?: string } }[];
}

/** The session token the app stored after a real sign-in through the form. */
export async function sessionToken(page: Page): Promise<string> {
  const token = await page.evaluate(() => sessionStorage.getItem('r2r.session.token'));
  if (!token) throw new Error('no session token in sessionStorage: sign in through the form first');
  return token;
}

/** Calls the BFF `/graphql` endpoint (same origin as the app) with the signed-in user's token. */
export async function graphql<T>(
  page: Page,
  query: string,
  variables: Record<string, unknown> = {},
  token?: string,
): Promise<GraphQLResponse<T>> {
  const bearer = token ?? (await sessionToken(page));
  const res = await page.request.post('/graphql', {
    headers: { authorization: `Bearer ${bearer}`, 'content-type': 'application/json' },
    data: { query, variables },
  });
  return (await res.json()) as GraphQLResponse<T>;
}

export interface ApplicationState {
  id: string;
  lifecycleState: string;
  product: { productType: string } | null;
}

/** `application(id)` as the signed-in applicant sees it. */
export async function fetchApplication(page: Page, id: string): Promise<GraphQLResponse<{ application: ApplicationState | null }>> {
  return graphql<{ application: ApplicationState | null }>(
    page,
    'query($id: ID!){ application(id:$id){ id lifecycleState product { productType } } }',
    { id },
  );
}
