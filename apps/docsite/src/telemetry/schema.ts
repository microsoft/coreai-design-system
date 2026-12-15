// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

export const TELEMETRY_EVENTS = {
  click: 'docsite.click',
  copy: 'docsite.copy',
  copyFailed: 'docsite.copy_failed',
  tabSelected: 'docsite.tab_selected',
  disclosureToggled: 'docsite.disclosure_toggled',
  outboundLink: 'docsite.outbound_link',
  agentResourceLink: 'docsite.agent_resource_link',
  searchUsed: 'docsite.search_used',
  searchResultSelected: 'docsite.search_result_selected',
  pageEngagement: 'docsite.page_engagement',
  pageLoadFailed: 'docsite.page_load_failed',
  shortcutUsed: 'docsite.shortcut_used',
  themeChanged: 'docsite.theme_changed',
  error: 'docsite.error',
} as const;

export type TelemetryEventName = (typeof TELEMETRY_EVENTS)[keyof typeof TELEMETRY_EVENTS];

export type TelemetryProperties = Record<string, string | number | boolean | undefined>;
