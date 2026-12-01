import {useEffect, useState, useRef} from 'react'
import {Link, useSearchParams, NavLink, useLocation} from 'react-router-dom'
import {apiFetch, describeError} from './api'
import type {NoteListOut} from './types'

export default function NoteList({version}: {version: number}) {
    const [items, setItems] = useState<NoteListOut['items']>([]);
    const [cursor, setCursor] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [searchParams] = useSearchParams();
    const {search} = useLocation();
    const tag = searchParams.get('tag');
    const keyRef = useRef(`${tag}|${version}`);
    keyRef.current = `${tag}|${version}`;

    async function load(nextCursor?: string | null) {
        const requestKey = `${tag}|${version}`;
        setError(null);
        if (nextCursor) setLoadingMore(true); else setLoading(true);
        try {
            const params = new URLSearchParams();
            if (tag) params.set('tag', tag);
            if (nextCursor) params.set('cursor', nextCursor);
            const qs = params.toString();
            const result = await apiFetch<NoteListOut>(`/notes/${qs ? `?${qs}` : ''}`);
            if (keyRef.current !== requestKey) return;
            setItems(prev => nextCursor ? [...prev, ...result.items] : result.items);
            setCursor(result.next_cursor);
        } catch (err) {
            if (keyRef.current === requestKey) setError(describeError(err));
        } finally {
            if (keyRef.current === requestKey) {
                if (nextCursor) setLoadingMore(false); else setLoading(false);
            }
        }
    }

    useEffect(() => {
        setCursor(null);
        setLoadingMore(false);
        load();
    }, [tag, version]);

    if (loading && items.length === 0) 
        return <p>Loading...</p>;

    if (error && items.length === 0) 
        return <p>{error}</p>;

    if (items.length === 0)
        return tag
            ? <p className="filter-bar"><span>No notes tagged <strong>{tag}</strong>.</span> <Link to="/notes" className="clear-filter" aria-label="Clear tag filter">Clear</Link></p>
            : <p>No notes yet.</p>;

    return (
        <div>
            {tag && (
                <p className="filter-bar"><span>Filtered by: <strong>{tag}</strong></span> <Link to="/notes" className="clear-filter" aria-label="Clear tag filter">Clear</Link></p>
            )}
            {error && <p className="error" role="alert">{error}</p>}
            <ul>
                {items.map(note => (
                    <li key={note.id}>
                        <NavLink to={{pathname: `/notes/${note.id}`, search}}><span>{note.title}</span><time dateTime={note.updated_at}>{new Date(note.updated_at).toLocaleDateString()}</time></NavLink>
                    </li>
                ))}
            </ul>
            {cursor && <button className="primary load-more" onClick={() => load(cursor)} disabled={loadingMore}>Load more</button>}
        </div>
    );

}