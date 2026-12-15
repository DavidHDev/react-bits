import useNearOnce from '../../hooks/useNearOnce';

export default function Reveal({ className, children }) {
  const [ref, entered] = useNearOnce('0px 0px -48px');
  return (
    <div ref={ref} className={className} data-reveal={entered ? 'visible' : 'waiting'}>
      {children}
    </div>
  );
}
