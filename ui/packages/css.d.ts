// A plugin's ui imports its stylesheet, which the application's Vite builds.
declare module '*.css';

// theme.css as text, for the test that measures its colors.
declare module '*.css?raw' {
  const text: string;
  export default text;
}
