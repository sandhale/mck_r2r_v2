import { graphql } from './__generated__';

export const LOGIN_MUTATION = graphql(`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
      expiresAt
      user {
        id
        email
        displayName
        role
      }
    }
  }
`);

export const LOGOUT_MUTATION = graphql(`
  mutation Logout {
    logout {
      success
    }
  }
`);

export const ME_QUERY = graphql(`
  query Me {
    me {
      id
      email
      displayName
      role
    }
  }
`);
