// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '../theme/ThemeProvider';
import { Playground } from './Playground';
import '../styles/Fonts.css';
import './Playground.css';

createRoot(document.getElementById('playground-root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <Playground />
    </ThemeProvider>
  </React.StrictMode>,
);
