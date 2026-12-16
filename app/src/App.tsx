import { Navigate, Route, Routes } from "react-router-dom";
import { useProfile } from "./data/queries";
import { useAuth, useSignInHold } from "./lib/auth";
import { useLinkTransitions } from "./lib/nav";
import { ClassPage } from "./screens/ClassPage";
import { History } from "./screens/History";
import { MakePractice } from "./screens/MakePractice";
import { Me } from "./screens/Me";
import { Practice } from "./screens/Practice";
import { Results } from "./screens/Results";
import { Review } from "./screens/Review";
import { Setup } from "./screens/Setup";
import { Shelf } from "./screens/Shelf";
import { Take } from "./screens/Take";
import { TestPage } from "./screens/TestPage";
import { Welcome } from "./screens/Welcome";
import { Writing } from "./screens/Writing";
import { Shell } from "./ui/Shell";

export default function App() {
  const { session, ready } = useAuth();
  const { held } = useSignInHold();
  if (!ready) return null;
  if (!session || held) return <Welcome />;
  return <SignedIn />;
}

function SignedIn() {
  const profile = useProfile();
  useLinkTransitions();
  if (profile.isLoading) return null;
  if (profile.data && !profile.data.setup_done) return <Setup />;
  return (
    <Routes>
      <Route path="/practice/new" element={<MakePractice />} />
      <Route path="/practice/writing/:setId" element={<Writing />} />
      <Route path="/take/:attemptId" element={<Take />} />
      <Route path="/results/:attemptId/review" element={<Review />} />
      <Route element={<Shell />}>
        <Route index element={<Shelf />} />
        <Route path="/class/:classId" element={<ClassPage />} />
        <Route path="/test/:testId" element={<TestPage />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/results/:attemptId" element={<Results />} />
        <Route path="/history" element={<History />} />
        <Route path="/me" element={<Me />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
