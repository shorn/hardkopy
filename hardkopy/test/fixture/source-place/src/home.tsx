import { Card } from './component/Card.tsx';
import { Link } from './component/Link.tsx';
import { data } from './data.ts';
import { md } from './md-vocabulary.tsx';
import Prose from './prose.md';

export const src = import.meta;

export const Home = () => (
  <>
    <h1>Home</h1>
    <Prose />
    {md`A [link in a template](/other).`}
    <Link to="/other" />
    <Link to={data.address} />
    <Card />
    {/* put here */}
  </>
);
