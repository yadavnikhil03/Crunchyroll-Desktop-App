import { CatHead } from "../art/Cat";

export default function ErrorScreen({ title, message, onRetry }) {
  return (
    <div className="error-screen" role="alert">
      <div className="error-words">
        <h1>{title}</h1>
        <p>{message}</p>
        <button className="button-primary" onClick={onRetry}>
          Try again
        </button>
      </div>
      <svg className="error-cat" viewBox="-240 -250 480 430" aria-hidden="true">
        <CatHead lid={0.42} pupil={0.9} mouth="frown" blush={false} />
      </svg>
    </div>
  );
}
