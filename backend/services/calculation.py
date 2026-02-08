def calc_ek(list_price, discount_percent, additional_discount_percent=0):
    """Calculate EK from list price using one- or two-stage discount."""
    intermediate = list_price * (1 - discount_percent / 100)
    if additional_discount_percent:
        return intermediate * (1 - additional_discount_percent / 100)
    return intermediate


def calc_line_item(ek, surcharge, time_minutes, hourly_rate, quantity):
    """Calculate derived values for a line item."""
    vk = ek * (1 + surcharge)
    labor = (time_minutes / 60) * hourly_rate
    gp_unit = vk + labor
    vk_total = gp_unit * quantity
    time_total = time_minutes * quantity
    return {
        'vk': round(vk, 2),
        'labor': round(labor, 2),
        'gp_unit': round(gp_unit, 2),
        'vk_total': round(vk_total, 2),
        'time_total': round(time_total, 2),
    }


def calc_title_summary(line_items, internal_hourly_rate=None):
    """Calculate totals for a title from its line items."""
    total_ek = 0
    total_vk = 0
    total_minutes = 0
    total_labor = 0
    material_margin = 0
    for item in line_items:
        computed = calc_line_item(
            item['ek'], item['surcharge'],
            item['time_minutes'], item['hourly_rate'],
            item['quantity']
        )
        total_ek += item['ek'] * item['quantity']
        total_vk += computed['vk_total']
        total_minutes += computed['time_total']
        total_labor += computed['labor'] * item['quantity']
        # Material margin: (VK_material - EK) * quantity, where VK_material = EK * (1 + surcharge)
        vk_material = item['ek'] * (1 + item['surcharge'])
        material_margin += (vk_material - item['ek']) * item['quantity']

    result = {
        'total_ek': round(total_ek, 2),
        'total_vk': round(total_vk, 2),
        'total_minutes': round(total_minutes, 2),
        'total_hours': round(total_minutes / 60, 2),
        'total_labor': round(total_labor, 2),
        'material_margin': round(material_margin, 2),
    }

    if internal_hourly_rate is not None:
        internal_labor_cost = (total_minutes / 60) * internal_hourly_rate
        deckungsbeitrag = total_vk - total_ek - internal_labor_cost
        deckungsbeitrag_percent = (deckungsbeitrag / total_vk * 100) if total_vk else 0
        result['internal_labor_cost'] = round(internal_labor_cost, 2)
        result['deckungsbeitrag'] = round(deckungsbeitrag, 2)
        result['deckungsbeitrag_percent'] = round(deckungsbeitrag_percent, 2)

    return result


def calc_project_summary(titles_with_items, internal_hourly_rate=None):
    """Calculate totals for an entire project."""
    total_ek = 0
    total_vk = 0
    total_minutes = 0
    total_labor = 0
    total_material_margin = 0
    for title_items in titles_with_items:
        summary = calc_title_summary(title_items)
        total_ek += summary['total_ek']
        total_vk += summary['total_vk']
        total_minutes += summary['total_minutes']
        total_labor += summary['total_labor']
        total_material_margin += summary['material_margin']

    result = {
        'total_ek': round(total_ek, 2),
        'total_vk': round(total_vk, 2),
        'total_minutes': round(total_minutes, 2),
        'total_hours': round(total_minutes / 60, 2),
        'total_days': round(total_minutes / 60 / 8, 2),
        'total_weeks': round(total_minutes / 60 / 40, 2),
        'total_labor': round(total_labor, 2),
        'material_margin': round(total_material_margin, 2),
    }

    if internal_hourly_rate is not None:
        internal_labor_cost = (total_minutes / 60) * internal_hourly_rate
        deckungsbeitrag = total_vk - total_ek - internal_labor_cost
        deckungsbeitrag_percent = (deckungsbeitrag / total_vk * 100) if total_vk else 0
        result['internal_labor_cost'] = round(internal_labor_cost, 2)
        result['deckungsbeitrag'] = round(deckungsbeitrag, 2)
        result['deckungsbeitrag_percent'] = round(deckungsbeitrag_percent, 2)

    return result
