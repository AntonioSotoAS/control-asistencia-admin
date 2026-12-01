import { Toaster } from "sileo";
import { AppRouter } from "./app/router";

export function App() {
  return (
    <>
      <Toaster position="top-right" theme="light" options={{ duration: 4500 }} />
      <AppRouter />
    </>
  );
}

export default App;
