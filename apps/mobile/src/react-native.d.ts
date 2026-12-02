declare module 'react-native' {
  import * as React from 'react';

  export interface ViewStyle {
    [key: string]: any;
  }
  export interface TextStyle {
    [key: string]: any;
  }
  export interface ImageStyle {
    [key: string]: any;
  }

  export const StyleSheet: {
    create<T extends Record<string, any>>(styles: T): T;
  };

  export const View: React.FC<any>;
  export const Text: React.FC<any>;
  export const TextInput: React.FC<any>;
  export const TouchableOpacity: React.FC<any>;
  export const ScrollView: React.FC<any>;
  export const FlatList: React.FC<any>;
  export const SafeAreaView: React.FC<any>;
  export const StatusBar: React.FC<any>;
  export const ActivityIndicator: React.FC<any>;
  export const KeyboardAvoidingView: React.FC<any>;
  export const Switch: React.FC<any>;
  export const Platform: {
    OS: 'ios' | 'android' | 'web';
    select: <T>(obj: { ios?: T; android?: T; default?: T }) => T;
  };
  export const Alert: {
    alert: (title: string, message?: string, buttons?: any[]) => void;
    prompt?: (title: string, message?: string, callbackOrButtons?: any) => void;
  };
  export const Linking: {
    openURL: (url: string) => Promise<any>;
  };
  export const RefreshControl: React.FC<any>;
  export const Modal: React.FC<any>;
}

declare module 'expo' {
  import * as React from 'react';
  export function registerRootComponent(component: React.ComponentType<any>): void;
}
