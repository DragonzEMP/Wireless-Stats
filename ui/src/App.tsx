import { AppStoreProvider } from "./store/app-store";
import { Shell } from "./app/Shell";

export default function App() {
  return (
    <AppStoreProvider>
      <Shell />
    </AppStoreProvider>
  );
}
