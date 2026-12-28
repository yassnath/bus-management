import { useState } from 'react';
import { day } from '../../lib/domain';
import type { Desk } from '../../types';

export function useRecordFilters(d: Desk) {
  const [date, setDate] = useState(day);
  const [bus, setBus] = useState('');
  const [member, setMember] = useState('');
  const [direction, setDirection] = useState('');

  const trips = d.trips;

  const filtered = trips.filter(
    (t) =>
      (!bus || t.id === bus) &&
      (!member || t.member === member) &&
      (!direction || Number(!!t.reverse) === +direction),
  );

  return {
    date,
    trips,
    filtered,
    props: {
      state: d.state,
      trips,
      date,
      setDate,
      bus,
      setBus,
      member,
      setMember,
      direction,
      setDirection,
    },
  };
}
