import {useState} from 'react';
import {AdminLayout,type AdminTab} from './AdminLayout';
import {AppointmentsPanel} from './AppointmentsPanel';
import {ServicesPanel} from './ServicesPanel';
import {HoursPanel} from './HoursPanel';
import {Gallery} from '@/components/Gallery';
export function AdminPanel(){const [tab,setTab]=useState<AdminTab>('appointments');return <AdminLayout activeTab={tab} onTabChange={setTab}>{tab==='appointments'&&<AppointmentsPanel/>}{tab==='services'&&<ServicesPanel/>}{tab==='hours'&&<HoursPanel/>}{tab==='gallery'&&<Gallery admin/>}</AdminLayout>}
