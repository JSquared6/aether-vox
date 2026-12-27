import { useEffect, useState } from 'react';
import { connect } from '../audio/spiritBox.js';
import { takeSeanceLine } from '../data/index.js';
import { useMessage } from './useMessage.js';

/**
 * Connects the Spirit Box to the Séance Script.
 *
 * @returns {{ word: string | null, lastName: string }} the word being spoken, and the last name heard, which new
 *   case files start with
 */
export function useSpiritWords() {
  const [word, showWord] = useMessage();
  const [lastName, setLastName] = useState('');
  useEffect(() => {
    connect({
      nextLine: takeSeanceLine,
      onSpoken: (text, isName) => {
        showWord(text.toUpperCase());
        if (isName) setLastName(text);
      },
    });
  }, [showWord]);
  return { word, lastName };
}
