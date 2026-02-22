import { Routes, Route } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import ScanScreen from "./screens/ScanScreen";
import ResultScreen from "./screens/ResultScreen";
import LogScreen from "./screens/LogScreen";
import ChatScreen from "./screens/ChatScreen";

export default function App() {
  return (
    <div className="min-h-dvh bg-gray-50 pb-16">
      <Routes>
        <Route path="/" element={<ScanScreen />} />
        <Route path="/result" element={<ResultScreen />} />
        <Route path="/log" element={<LogScreen />} />
        <Route path="/chat" element={<ChatScreen />} />
      </Routes>
      <BottomNav />
    </div>
  );
}
