import { Link as RouterLink } from "react-router-dom";
import { pageHref } from "../data/routeMeta";

// Use the same public URL for client navigation and pre-rendered anchors.
export default function PageLink({ to, ...props }) {
  return <RouterLink {...props} to={pageHref(to)} />;
}
