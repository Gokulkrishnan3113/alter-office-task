import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';

const API_CONFIG = {
    BASE_URL: 'https://beta-api.itwcrm.com',
    TOKEN: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NDE0LCJ1c2VyX2lkIjo0MTQsInVzZXJFbWFpbCI6ImFrc2hheW9ydG9uMTBAZ21haWwuY29tIiwidXNlck5hbWUiOiJQbGFjZW1lbnQgT25lIiwiZGV2aWNlSWQiOiIiLCJyb2xlcyI6WyJBRE1JTiIsIlBPIl0sImlhdCI6MTc1NzY2NjYxMH0.OPeP0XAWkGVZW1flGNjy71MBD0pO3YcGvztDIEw_cwU',
};

async function apiGetEvents(params) {
    const { pageNo = 1, eventStatus = 'UPCOMING', searchFor = '' } = params || {};
    const url = new URL(`${API_CONFIG.BASE_URL}/event/web/list`);
    url.searchParams.set('pageNo', pageNo);
    url.searchParams.set('eventStatus', eventStatus);
    if (searchFor) url.searchParams.set('searchFor', searchFor);

    const res = await fetch(url.toString(), {
        headers: {
            'Accept': 'application/json',
            'x-authorization-token': API_CONFIG.TOKEN,
        },
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
}

async function getInventory() {
    const url = new URL(`${API_CONFIG.BASE_URL}/admin/users/filters`);
    const res = await fetch(url.toString(), {
        headers: {
            'Accept': 'application/json',
            'x-authorization-token': API_CONFIG.TOKEN,
        },
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    const result = res.json();
    return result.filters.inventories;
}

async function apiGetProjectOwners(params) {
    const { pageNo = 1, searchFor = '' } = params || {};
    const url = new URL(`${API_CONFIG.BASE_URL}/admin/users/project-owners`);
    url.searchParams.set('pageNo', pageNo);
    if (searchFor) url.searchParams.set('searchFor', searchFor);

    const res = await fetch(url.toString(), {
        headers: {
            'Accept': 'application/json',
            'x-authorization-token': API_CONFIG.TOKEN,
        },
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
}

async function apiCreateEvents(eventsPayload) {
    const res = await fetch(`${API_CONFIG.BASE_URL}/admin/events`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-authorization-token': API_CONFIG.TOKEN,
        },
        body: JSON.stringify({ events: eventsPayload }),
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
}

function EventCard({ event }) {
    const start = new Date(event.eventStartDate).toLocaleString();
    const end = new Date(event.eventEndDate).toLocaleString();
    return (
        <div style={{ border: '1px solid gray', padding: '8px', margin: '8px' }}>
            <h3>{event.eventName}</h3>
            <div>Type: {event.eventType}</div>
            <div>Inventories: {event.noOfInventories}</div>
            <div>{start} — {end}</div>
            <div>
                {event.inventories?.map(inv => (
                    <span key={inv.id} style={{ marginRight: '5px' }}>{inv.name}</span>
                ))}
            </div>
            <div>Owners: {event.projectOwners?.map(o => o.productOwnerName).join(', ')}</div>
        </div>
    );
}

function Pagination({ pageNo, totalPages, onChange }) {
    return (
        <div style={{ marginTop: '10px' }}>
            <button disabled={pageNo <= 1} onClick={() => onChange(pageNo - 1)}>Prev</button>
            <span> Page {pageNo} of {totalPages} </span>
            <button disabled={pageNo >= totalPages} onClick={() => onChange(pageNo + 1)}>Next</button>
        </div>
    );
}

function InventoryEditor({ inventories, setInventories, projectOwners }) {
    function addInventory() {
        setInventories([...inventories, { id: 46, name: '', projectOwnerUserIds: [], blockedIndustryIdsToAdd: [], blockedIndustryIdsToRemove: [], blockedIndustryIds: [], smeUserIds: [] }]);
    }
    function removeInventory(id) {
        setInventories(inventories.filter(i => i.id !== id));
    }
    function updateInventory(id, patch) {
        setInventories(inventories.map(i => i.id === id ? { ...i, ...patch } : i));
    }

    return (
        <div>
            <h4>Inventories</h4>
            <button onClick={addInventory}>Add inventory</button>
            {inventories.length === 0 && <div>No inventories yet.</div>}
            {inventories.map((inv) => (
                <div key={inv.id} style={{ border: '1px solid gray', padding: '5px', margin: '5px' }}>
                    <input placeholder="Inventory name" value={inv.name} onChange={e => updateInventory(inv.id, { name: e.target.value })} />
                    <button onClick={() => removeInventory(inv.id)}>Remove</button>
                    <div>
                        <label>Owner(s): </label>
                        <select multiple value={inv.projectOwnerUserIds || []} onChange={e => {
                            const opts = Array.from(e.target.selectedOptions).map(o => Number(o.value));
                            updateInventory(inv.id, { projectOwnerUserIds: opts });
                        }}>
                            {projectOwners?.map(u => (
                                <option key={u.userId} value={u.userId}>{u.fullName || `${u.firstName} ${u.lastName}`}</option>
                            ))}
                        </select>
                    </div>
                </div>
            ))}
        </div>
    );
}

function EventsListPage() {
    const [pageNo, setPageNo] = useState(1);
    const [eventsResp, setEventsResp] = useState(null);
    const [loading, setLoading] = useState(false);
    const [searchFor, setSearchFor] = useState('');
    const [statusFilter, setStatusFilter] = useState('UPCOMING');

    useEffect(() => {
        loadEvents();
    }, [pageNo, statusFilter]);

    async function loadEvents() {
        try {
            setLoading(true);
            const data = await apiGetEvents({ pageNo, eventStatus: statusFilter, searchFor });
            setEventsResp(data);
        } catch (err) {
            console.error(err);
            setEventsResp(null);
        } finally {
            setLoading(false);
        }
    }

    // entry point
    return (
        <div>
            <h1>Events Dashboard</h1>
            <div>
                <Link to="/">List</Link> | <Link to="/add">Add Event</Link>
            </div>
            <div>
                <input value={searchFor} onChange={e => setSearchFor(e.target.value)} placeholder="Search events..." />
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                    <option value="UPCOMING">Upcoming</option>
                    <option value="ONGOING">Ongoing</option>
                    <option value="PREVIOUS">Previous</option>
                    <option value="ALL">All</option>
                </select>
                <button onClick={() => { setPageNo(1); loadEvents(); }}>Search</button>
            </div>
            {loading ? <div>Loading events…</div> : (
                <div>
                    {eventsResp?.data?.events?.length ? eventsResp.data.events.map(ev => (
                        <EventCard key={ev.eventId} event={ev} />
                    )) : <div>No events found.</div>}
                    <Pagination pageNo={eventsResp?.pageNo || 1} totalPages={eventsResp?.totalPages || 1} onChange={(p) => { setPageNo(p); }} />
                    <div>Total entries: {eventsResp?.totalNoOfEntries ?? '-'}</div>
                </div>
            )}
        </div>
    );
}

function AddEventPage() {
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: '', type: 'CRICKET', startDate: '', endDate: '', inventories: [] });
    const [projectOwners, setProjectOwners] = useState([]);
    const [ownersLoading, setOwnersLoading] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);

    useEffect(() => {
        loadProjectOwners();
    }, []);

    async function loadProjectOwners() {
        try {
            setOwnersLoading(true);
            const d = await apiGetProjectOwners({ pageNo: 1 });
            console.log(d);
            setProjectOwners(d?.data?.users || []);
        } catch (err) {
            console.error(err);
            setProjectOwners([]);
        } finally {
            setOwnersLoading(false);
        }
    }

    function resetForm() {
        setForm({ name: '', type: 'CRICKET', startDate: '', endDate: '', inventories: [] });
    }

    async function handleCreate() {
        if (!form.name || !form.startDate || !form.endDate) {
            alert('Please fill name, start date and end date');
            return;
        }
        const payloadInventories = form.inventories.map((inv, idx) => ({
            id: inv.id || 46,
            projectOwnerUserIds: inv.projectOwnerUserIds || [],
            blockedIndustryIdsToAdd: [],
            blockedIndustryIdsToRemove: [],
            blockedIndustryIds: [],
            smeUserIds: []
        }));

        const body = [{
            name: form.name,
            type: form.type,
            startDate: new Date(form.startDate).toISOString(),
            endDate: new Date(form.endDate).toISOString(),
            closeByDate: new Date(form.endDate).toISOString(),
            locations: [],
            description: '',
            inventories: payloadInventories,
            links: null
        }];

        try {
            setCreateLoading(true);
            await apiCreateEvents(body);
            alert('Event created successfully');
            resetForm();
            navigate('/');
        } catch (err) {
            console.error(err);
            alert('Failed to create event');
        } finally {
            setCreateLoading(false);
        }
    }

    return (
        <div>
            <h2>Create Event</h2>
            <div>
                <Link to="/">List</Link> | <Link to="/add">Add Event</Link>
            </div>
            <div>
                <label>Name </label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
                <label>Type </label>
                <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                    <option value="CRICKET">CRICKET</option>
                    <option value="OTHERS">OTHERS</option>
                    <option value="HOCKEY">HOCKEY</option>
                    <option value="FOOTBALL">FOOTBALL</option>
                </select>
            </div>
            <div>
                <label>Start date </label>
                <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div>
                <label>End date </label>
                <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} />
            </div>
            {ownersLoading ? <div>Loading owners…</div> : <InventoryEditor inventories={form.inventories} setInventories={(inv) => setForm({ ...form, inventories: inv })} projectOwners={projectOwners} />}
            <button onClick={handleCreate} disabled={createLoading}>{createLoading ? 'Creating...' : 'Create event'}</button>
            <button onClick={() => navigate('/')}>Cancel</button>
        </div>
    );
}

export default function EventsApp() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<EventsListPage />} />
                <Route path="/add" element={<AddEventPage />} />
            </Routes>
        </Router>
    );
}