import * as React from 'react';

declare global {
  namespace JSX {
    type Element = React.ReactElement<unknown, unknown>;
    interface ElementClass extends React.Component<unknown> {
      render(): React.ReactNode;
    }
    interface IntrinsicElements {
      [elemName: string]: unknown;
    }
  }
}
