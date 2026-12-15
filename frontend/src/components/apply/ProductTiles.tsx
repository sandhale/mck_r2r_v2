import { RadioTile, TileGroup } from '@carbon/react';
import type { ProductsQuery } from '../../graphql/__generated__/graphql';

export type ProductItem = ProductsQuery['products'][number];

const DESCRIPTIONS: Record<ProductItem['productType'], string> = {
  CURRENT: 'For everyday spending, bills and payments.',
  SAVINGS: 'For putting money aside, with access when you need it.',
};

interface Props {
  products: readonly ProductItem[];
  value: string | null;
  onChange: (productCode: string) => void;
  error?: string | null;
}

/** "Account type (required)" radio tiles built from the Products query. */
export function ProductTiles({ products, value, onChange, error }: Props) {
  return (
    <div className={error ? 'r2r-tiles--invalid' : undefined}>
      <TileGroup
        legend="Account type (required)"
        name="product"
        valueSelected={value ?? undefined}
        onChange={(selected: unknown) => onChange(String(selected))}
      >
        {products.map((p) => (
          <RadioTile key={p.productCode} id={`product-${p.productCode}`} value={p.productCode}>
            <span className="r2r-tile-title">{p.name}</span>
            <span className="r2r-tile-text">{DESCRIPTIONS[p.productType]}</span>
          </RadioTile>
        ))}
      </TileGroup>
      {error && (
        <p className="r2r-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
