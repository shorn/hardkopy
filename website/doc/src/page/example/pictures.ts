/* The pictures of the two example pages, hydration/ and enhancement/. */
import kopi from '#public/kopi.svg';
import bean from './bean.svg';
import pot from './pot.svg';

export const pictures = [
  // Two ways to write the address of public/kopi.svg. Only one of them should stay.
  { address: kopi, alt: 'A cup of kopi' },
  { address: '/kopi.svg', alt: 'The same cup of kopi' },
  { address: bean, alt: 'A coffee bean' },
  { address: pot, alt: 'A coffee pot with a long spout' },
] as const;
