import { md } from './md-vocabulary.tsx';
import './footer.css';

const hours = md`We answer **every day**.`;

export const Footer = () => <footer>{hours}</footer>;
