import { graphql } from './__generated__';
import type { ApplicationByIdQuery } from './__generated__/graphql';

export const PRODUCTS_QUERY = graphql(`
  query Products {
    products {
      id
      productCode
      productType
      name
    }
  }
`);

export const CREATE_APPLICATION_MUTATION = graphql(`
  mutation CreateApplication($input: CreateApplicationInput!) {
    createApplication(input: $input) {
      application {
        id
        productCode
        lifecycleState
        version
        product {
          id
          name
          productType
        }
        eligibility {
          isEligible
          assessedAt
        }
      }
    }
  }
`);

export const APPLICATION_BY_ID_QUERY = graphql(`
  query ApplicationById($id: ID!) {
    application(id: $id) {
      id
      productCode
      lifecycleState
      version
      product {
        id
        name
        productType
      }
      eligibility {
        isEligible
        assessedAt
      }
    }
  }
`);

export const SUBMIT_DETAILS_MUTATION = graphql(`
  mutation SubmitDetails($input: SubmitDetailsInput!) {
    submitDetails(input: $input) {
      application {
        id
        productCode
        lifecycleState
        version
        product {
          id
          name
          productType
        }
        eligibility {
          isEligible
          assessedAt
        }
      }
    }
  }
`);

export type ApplicationData = NonNullable<ApplicationByIdQuery['application']>;
