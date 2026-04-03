// Type stubs for @nimbalyst/extension-sdk
declare module '@nimbalyst/extension-sdk' {
  import { ComponentType } from 'react';

  export interface EditorHost {
    readonly filePath: string;
    readonly fileName: string;
    readonly theme: string;
    readonly isActive: boolean;
    readonly workspaceId?: string;
    readonly supportsSourceMode?: boolean;
    readonly storage: ExtensionStorage;

    loadContent(): Promise<string>;
    loadBinaryContent(): Promise<ArrayBuffer>;
    saveContent(content: string | ArrayBuffer): Promise<void>;
    setDirty(isDirty: boolean): void;

    onFileChanged(callback: (newContent: string) => void): () => void;
    onSaveRequested(callback: () => void): () => void;
    onThemeChanged(callback: (theme: string) => void): () => void;

    openHistory(): void;
    toggleSourceMode?(): void;
    onSourceModeChanged?(callback: (isSourceMode: boolean) => void): () => void;
    isSourceModeActive?(): boolean;

    getConfig?<T>(key: string, defaultValue?: T): T;
    registerMenuItems(items: EditorMenuItem[]): void;
  }

  export interface EditorMenuItem {
    label: string;
    icon?: string;
    onClick: () => void;
  }

  export interface EditorHostProps {
    host: EditorHost;
  }

  export interface ExtensionStorage {
    get<T>(key: string): T | undefined;
    set<T>(key: string, value: T): Promise<void>;
    delete(key: string): Promise<void>;
    getGlobal<T>(key: string): T | undefined;
    setGlobal<T>(key: string, value: T): Promise<void>;
    deleteGlobal(key: string): Promise<void>;
    getSecret(key: string): Promise<string | undefined>;
    setSecret(key: string, value: string): Promise<void>;
    deleteSecret(key: string): Promise<void>;
  }

  export interface ExtensionContext {
    manifest: any;
    extensionPath: string;
    services: ExtensionServices;
    subscriptions: any[];
  }

  export interface ExtensionServices {
    filesystem: ExtensionFileSystemService;
    ui: ExtensionUIService;
    ai?: any;
    configuration?: ExtensionConfigurationService;
  }

  export interface ExtensionFileSystemService {
    readFile(path: string): Promise<string>;
    writeFile(path: string, content: string): Promise<void>;
    fileExists(path: string): Promise<boolean>;
    findFiles(pattern: string): Promise<string[]>;
  }

  export interface ExtensionUIService {
    showInfo(message: string): void;
    showWarning(message: string): void;
    showError(message: string): void;
  }

  export interface ExtensionConfigurationService {
    get<T>(key: string, defaultValue?: T): T;
    update(key: string, value: unknown, scope?: 'user' | 'workspace'): Promise<void>;
    getAll(): Record<string, unknown>;
  }

  export interface AIToolContext {
    workspacePath?: string;
    activeFilePath?: string;
    extensionContext: ExtensionContext;
  }

  export interface ExtensionToolResult {
    success?: boolean;
    message?: string;
    data?: unknown;
    error?: string;
    errorContext?: Record<string, unknown>;
  }

  export interface JSONSchemaProperty {
    type: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'null';
    description?: string;
    enum?: Array<string | number>;
    items?: JSONSchemaProperty;
    properties?: Record<string, JSONSchemaProperty>;
    required?: string[];
    default?: unknown;
  }

  export interface JSONSchema {
    type: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';
    properties?: Record<string, JSONSchemaProperty>;
    required?: string[];
    items?: JSONSchema;
    description?: string;
  }

  export interface SettingsPanelProps {
    storage: ExtensionStorage;
    theme: string;
  }

  export interface PanelHostProps {
    host: {
      readonly storage: ExtensionStorage;
      readonly theme: string;
    };
  }

  export interface ExtensionAITool {
    name: string;
    description: string;
    inputSchema: JSONSchema;
    parameters?: JSONSchema;
    scope?: 'global' | 'editor';
    editorFilePatterns?: string[];
    handler: (
      params: Record<string, unknown>,
      context: AIToolContext
    ) => Promise<ExtensionToolResult>;
  }
}

declare module '@nimbalyst/extension-sdk/vite' {
  export function createExtensionConfig(options: { entry: string }): any;
}
