"""
function for validate request json
"""

from collections import namedtuple
from typing import Any, Dict, Mapping, TypeVar, cast

from flask import Request
from marshmallow import Schema, ValidationError

T = TypeVar("T")


def validate_object(schema: T, dict: Any) -> T:
    template: Schema = cast(Schema, schema)
    err = template.validate(dict)
    if err:
        raise ValidationError(err)
    result = cast(T, namedtuple(schema.__class__.__name__, dict.keys())(*dict.values()))
    return result  # type: ignore[return-value]


TT = TypeVar("TT")


def validate_request(schema: TT, request: Request, method="POST") -> TT:
    template: Schema = cast(Schema, schema())

    # parse request
    dict_value: Mapping[str, Any]
    if method == "GET":
        dict_value = request.args.to_dict()
    else:
        dict_value = request.get_json()  # type: ignore

    value = cast(Dict[Any, Any], template.load(data=dict_value))

    # schema template validate dict
    err = template.validate(value)
    if err:
        raise ValidationError(err)

    # fill object with data from dict
    # result = namedtuple(schema.__class__.__name__, dict.keys())(*dict.values())  # type: ignore

    out = schema  # type:ignore

    # print("row.keys()", value.keys())
    # print("value.values()", value.values())

    for key in value.keys():
        # print("---", key, value[key])
        setattr(out, key, value[key])

    return out  # type:ignore

    # return result  # type: ignore[return-value]
