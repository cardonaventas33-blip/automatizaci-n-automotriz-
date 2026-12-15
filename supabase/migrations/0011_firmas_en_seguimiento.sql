-- El seguimiento público muestra las firmas del cliente de la visita actual.
create or replace function public.get_tracking(p_public_id uuid)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select jsonb_build_object(
    'placa', v.placa,
    'brand', v.brand,
    'model', v.model,
    'year', v.year,
    'status', v.status,
    'can_respond', private.can_respond(v.status),
    'received_at', v.created_at,
    'last_received_at', v.received_at,
    'updated_at', v.updated_at,
    'customer_first_name', split_part(btrim(coalesce(c.name, '')), ' ', 1),
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'component', s.component, 'label', s.service_label,
               'done', s.done, 'approval', s.approval)
             order by s.created_at)
      from public.service_items s where s.vehicle_id = v.id
    ), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('status', e.status, 'note', e.note, 'at', e.created_at)
                       order by e.created_at)
      from public.vehicle_events e where e.vehicle_id = v.id
    ), '[]'::jsonb),
    'photos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id,
               'path', p.storage_path,
               'at', p.created_at,
               'pins', coalesce((
                 select jsonb_agg(jsonb_build_object('x', a.x_pct, 'y', a.y_pct, 'text', a.text) order by a.created_at)
                 from public.annotations a where a.photo_id = p.id
               ), '[]'::jsonb)
             ) order by p.created_at)
      from public.photos p where p.vehicle_id = v.id
    ), '[]'::jsonb),
    'signatures', coalesce((
      select jsonb_agg(jsonb_build_object('kind', x.kind, 'name', x.signer_name, 'image', x.image, 'at', x.created_at)
                       order by x.created_at)
      from (
        select distinct on (sg.kind) sg.kind, sg.signer_name, sg.image, sg.created_at
        from public.vehicle_signatures sg
        where sg.vehicle_id = v.id and sg.created_at >= v.received_at
        order by sg.kind, sg.created_at desc
      ) x
    ), '[]'::jsonb)
  )
  from public.vehicles v
  left join public.customers c on c.id = v.customer_id
  where v.public_id = p_public_id;
$function$;
