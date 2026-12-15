// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

interface ImportMetaEnv {
  /** Application Insights connection string. Unset disables browser telemetry. */
  readonly VITE_DOCSITE_APPINSIGHTS_CONNECTION_STRING?: string;
  /** Environment label added to every telemetry item. Defaults to `production`. */
  readonly VITE_DOCSITE_TELEMETRY_ENVIRONMENT?: string;
}
